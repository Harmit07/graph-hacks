import logging
from typing import Dict, Any, List
from app.db.connection import get_graph, drop_tenant_graph
from app.db.schema import init_schema
from app.db.embeddings import generate_embedding, to_cypher_vec
from app.config import settings

logger = logging.getLogger(__name__)


def escape_str(s: str) -> str:
    """Safely escapes strings for Cypher literals."""
    if s is None:
        return ""
    return str(s).replace("\\", "\\\\").replace("'", "\\'").replace("\n", " ")


# -------------------------------------------------------------
# ACME DATASET: Payments & E-Commerce Stack
# -------------------------------------------------------------

ACME_SERVICES = [
    # Tier 1 - Edge & Gateway
    ("api-gateway", 1, "Go", "github.com/acme/api-gateway", "healthy", "Edge routing, TLS termination and auth validation"),
    ("web-storefront", 1, "TypeScript", "github.com/acme/storefront", "healthy", "Next.js customer-facing e-commerce portal"),
    ("mobile-bff", 1, "Kotlin", "github.com/acme/mobile-bff", "healthy", "Backend for Mobile applications"),
    # Tier 1 - Core Checkout & Payments
    ("checkout-service", 1, "Go", "github.com/acme/checkout-service", "healthy", "Orchestrates order creation, tax, and checkout flow"),
    ("payment-router", 1, "Java", "github.com/acme/payment-router", "healthy", "Dispatches payment intents to PSPs and internal ledger"),
    ("stripe-connector", 1, "Go", "github.com/acme/stripe-connector", "healthy", "Integrates with Stripe API for card processing and webhooks"),
    ("fraud-detector", 2, "Python", "github.com/acme/fraud-detector", "healthy", "Real-time ML scoring for risky payment patterns"),
    ("ledger-service", 1, "Rust", "github.com/acme/ledger-service", "healthy", "Double-entry bookkeeping and balance verification"),
    ("token-vault", 1, "C++", "github.com/acme/token-vault", "healthy", "PCI-DSS compliant encrypted card token storage"),
    # Tier 2 - Order & Inventory
    ("order-service", 1, "Java", "github.com/acme/order-service", "healthy", "Manages order lifecycle, fulfillment status, and history"),
    ("inventory-manager", 1, "Go", "github.com/acme/inventory-manager", "healthy", "Real-time stock reservation and warehouse sync"),
    ("warehouse-dispatch", 2, "Go", "github.com/acme/warehouse-dispatch", "healthy", "Coordinates shipping carriers and dispatch tickets"),
    ("notification-service", 2, "TypeScript", "github.com/acme/notification-service", "healthy", "Email, SMS, and push notification delivery"),
    ("tax-calculator", 2, "Python", "github.com/acme/tax-calculator", "healthy", "Calculates regional tax rates via TaxJar and fallback cache"),
    ("pricing-engine", 2, "Go", "github.com/acme/pricing-engine", "healthy", "Dynamic price tiers and localized currency conversions"),
    ("promo-service", 2, "Java", "github.com/acme/promo-service", "healthy", "Coupon validation and discount rules engine"),
    # Tier 1/2 - Identity & Security
    ("auth-service", 1, "Rust", "github.com/acme/auth-service", "healthy", "JWT issuance, OAuth2 provider and session verification"),
    ("session-store", 1, "Go", "github.com/acme/session-store", "healthy", "Distributed user session management"),
    ("user-profile", 2, "Go", "github.com/acme/user-profile", "healthy", "Customer metadata, preferences, and saved addresses"),
    ("kyc-verification", 2, "Python", "github.com/acme/kyc-verification", "healthy", "ID verification and compliance checks"),
    # Tier 0 - Data Stores & Queues
    ("postgres-primary", 0, "C", "infra/rds-primary", "healthy", "Primary transactional relational database"),
    ("postgres-replica", 0, "C", "infra/rds-replica", "healthy", "Read replica for reporting and read-heavy queries"),
    ("redis-cache", 0, "C", "infra/elasticache-redis", "healthy", "In-memory caching for catalogs, sessions, and rates"),
    ("kafka-cluster", 0, "Java", "infra/msk-kafka", "healthy", "Event streaming bus for payments, orders, and audit logs"),
    ("payment-queue", 1, "Java", "infra/sqs-payments", "healthy", "Dead-letter and async processing queue for payment events"),
    ("elasticsearch-catalog", 2, "Java", "infra/es-catalog", "healthy", "Product catalog search and autocomplete"),
    # Tier 2 - Analytics & Ops
    ("bi-exporter", 3, "Python", "github.com/acme/bi-exporter", "healthy", "ETL jobs exporting transaction data to BigQuery"),
    ("audit-logger", 2, "Rust", "github.com/acme/audit-logger", "healthy", "Immutable compliance and security event ledger"),
    ("reconciliation-worker", 2, "Go", "github.com/acme/reconciliation-worker", "healthy", "Daily bank settlement and Stripe payout matching"),
    ("customer-support-api", 3, "TypeScript", "github.com/acme/support-api", "healthy", "Internal tool API for refund and order investigation"),
    ("cart-service", 1, "Go", "github.com/acme/cart-service", "healthy", "Shopping cart state and item reservation"),
    ("search-api", 2, "Go", "github.com/acme/search-api", "healthy", "Catalog querying interface backed by Elasticsearch"),
    ("recommendation-engine", 3, "Python", "github.com/acme/recs-engine", "healthy", "Personalized product recommendations"),
    ("rate-limiter", 1, "Rust", "github.com/acme/rate-limiter", "healthy", "Distributed token bucket rate limiter at edge"),
    ("cdn-cache", 0, "C", "infra/cloudfront", "healthy", "Static asset and edge API caching")
]

ACME_DEPENDENCIES = [
    ("api-gateway", "rate-limiter"),
    ("api-gateway", "auth-service"),
    ("api-gateway", "web-storefront"),
    ("api-gateway", "mobile-bff"),
    ("web-storefront", "cart-service"),
    ("web-storefront", "checkout-service"),
    ("web-storefront", "search-api"),
    ("mobile-bff", "cart-service"),
    ("mobile-bff", "checkout-service"),
    ("cart-service", "redis-cache"),
    ("cart-service", "inventory-manager"),
    ("search-api", "elasticsearch-catalog"),
    ("search-api", "redis-cache"),
    ("checkout-service", "cart-service"),
    ("checkout-service", "order-service"),
    ("checkout-service", "tax-calculator"),
    ("checkout-service", "pricing-engine"),
    ("checkout-service", "promo-service"),
    ("checkout-service", "payment-router"),
    ("payment-router", "stripe-connector"),
    ("payment-router", "token-vault"),
    ("payment-router", "fraud-detector"),
    ("payment-router", "ledger-service"),
    ("payment-router", "payment-queue"),
    ("stripe-connector", "audit-logger"),
    ("ledger-service", "postgres-primary"),
    ("order-service", "postgres-primary"),
    ("order-service", "inventory-manager"),
    ("order-service", "notification-service"),
    ("order-service", "kafka-cluster"),
    ("inventory-manager", "postgres-primary"),
    ("inventory-manager", "warehouse-dispatch"),
    ("auth-service", "session-store"),
    ("session-store", "redis-cache"),
    ("user-profile", "postgres-primary"),
    ("user-profile", "redis-cache"),
    ("kyc-verification", "postgres-primary"),
    ("tax-calculator", "redis-cache"),
    ("fraud-detector", "redis-cache"),
    ("fraud-detector", "kafka-cluster"),
    ("notification-service", "kafka-cluster"),
    ("reconciliation-worker", "ledger-service"),
    ("reconciliation-worker", "postgres-replica"),
    ("bi-exporter", "postgres-replica"),
    ("postgres-replica", "postgres-primary"),
    ("payment-queue", "kafka-cluster"),
    ("audit-logger", "kafka-cluster"),
    ("recommendation-engine", "elasticsearch-catalog"),
]

ACME_TEAMS = [
    ("Payments Platform Team", "Owns payment-router, stripe-connector, ledger-service, token-vault", "#ops-payments"),
    ("Core Commerce Team", "Owns checkout-service, order-service, cart-service, inventory-manager", "#ops-checkout"),
    ("Identity & Security Team", "Owns auth-service, session-store, token-vault, kyc-verification", "#ops-security"),
    ("Infrastructure & SRE Team", "Owns postgres, redis, kafka, api-gateway, rate-limiter", "#ops-infra"),
    ("Customer Experience Team", "Owns web-storefront, mobile-bff, notification-service, search-api", "#ops-cx")
]

ACME_TEAM_OWNERSHIP = [
    ("Payments Platform Team", "payment-router"),
    ("Payments Platform Team", "stripe-connector"),
    ("Payments Platform Team", "ledger-service"),
    ("Payments Platform Team", "token-vault"),
    ("Payments Platform Team", "payment-queue"),
    ("Payments Platform Team", "reconciliation-worker"),
    ("Core Commerce Team", "checkout-service"),
    ("Core Commerce Team", "order-service"),
    ("Core Commerce Team", "cart-service"),
    ("Core Commerce Team", "inventory-manager"),
    ("Core Commerce Team", "pricing-engine"),
    ("Core Commerce Team", "promo-service"),
    ("Core Commerce Team", "warehouse-dispatch"),
    ("Identity & Security Team", "auth-service"),
    ("Identity & Security Team", "session-store"),
    ("Identity & Security Team", "fraud-detector"),
    ("Identity & Security Team", "kyc-verification"),
    ("Identity & Security Team", "audit-logger"),
    ("Infrastructure & SRE Team", "api-gateway"),
    ("Infrastructure & SRE Team", "rate-limiter"),
    ("Infrastructure & SRE Team", "postgres-primary"),
    ("Infrastructure & SRE Team", "postgres-replica"),
    ("Infrastructure & SRE Team", "redis-cache"),
    ("Infrastructure & SRE Team", "kafka-cluster"),
    ("Customer Experience Team", "web-storefront"),
    ("Customer Experience Team", "mobile-bff"),
    ("Customer Experience Team", "notification-service"),
    ("Customer Experience Team", "search-api"),
    ("Customer Experience Team", "tax-calculator")
]

ACME_PEOPLE = [
    ("Elena Rostova", "Lead Payments Architect", "elena@acme.corp", "UTC-5", 1, "Payments Platform Team"),
    ("Marcus Chen", "Principal SRE", "marcus@acme.corp", "UTC-8", 1, "Infrastructure & SRE Team"),
    ("Priya Sharma", "Staff Backend Engineer", "priya@acme.corp", "UTC+5.5", 2, "Payments Platform Team"),
    ("David Kim", "Senior Fraud & Security Eng", "david.k@acme.corp", "UTC-8", 2, "Identity & Security Team"),
    ("Sarah Jenkins", "Core Commerce Tech Lead", "sarah.j@acme.corp", "UTC-5", 1, "Core Commerce Team"),
    ("Liam O'Connor", "Senior Backend Engineer", "liam@acme.corp", "UTC+0", 2, "Core Commerce Team"),
    ("Aisha Patel", "Database Administrator (Postgres)", "aisha@acme.corp", "UTC+5.5", 1, "Infrastructure & SRE Team"),
    ("Carlos Mendez", "Streaming Infrastructure SRE", "carlos@acme.corp", "UTC-6", 2, "Infrastructure & SRE Team"),
    ("Hannah Abbott", "Security Engineer (PCI)", "hannah@acme.corp", "UTC-5", 1, "Identity & Security Team"),
    ("Toby Flenderson", "Compliance & Audit Specialist", "toby@acme.corp", "UTC-5", 3, "Identity & Security Team"),
    ("Jin Woo", "Order Lifecycle Specialist", "jin@acme.corp", "UTC+9", 2, "Core Commerce Team"),
    ("Nadia Volkov", "Distributed Systems Engineer", "nadia@acme.corp", "UTC+1", 2, "Payments Platform Team"),
    ("Omar Farooq", "Frontend Platform Lead", "omar@acme.corp", "UTC-5", 2, "Customer Experience Team"),
    ("Zoe Martinez", "API Gateway Specialist", "zoe@acme.corp", "UTC-8", 1, "Infrastructure & SRE Team"),
    ("Benjamin Hayes", "Senior Ledger Developer", "ben@acme.corp", "UTC-5", 2, "Payments Platform Team"),
    ("Rachel Green", "Inventory Domain Lead", "rachel@acme.corp", "UTC-5", 2, "Core Commerce Team"),
    ("Vikram Singh", "Kafka Platform Engineer", "vikram@acme.corp", "UTC+5.5", 2, "Infrastructure & SRE Team"),
    ("Chloe Dupont", "Checkout UX Backend Engineer", "chloe@acme.corp", "UTC+1", 2, "Customer Experience Team"),
    ("Daniel Vance", "Disaster Recovery Lead", "daniel@acme.corp", "UTC-8", 1, "Infrastructure & SRE Team"),
    ("Fatima Zahra", "Notification Systems Engineer", "fatima@acme.corp", "UTC+0", 3, "Customer Experience Team"),
    ("Lucas Silva", "Redis & Cache Specialist", "lucas@acme.corp", "UTC-3", 2, "Infrastructure & SRE Team"),
    ("Grace Hopper", "Chief Incident Commander", "grace@acme.corp", "UTC-5", 1, "Infrastructure & SRE Team")
]

ACME_PROCEDURES = [
    {
        "id": "PROC-PAY-01",
        "name": "Drain and Recycle payment-router Connection Pool",
        "incident_type": "payment_latency",
        "success_count": 18,
        "failure_count": 1,
        "steps": [
            ("1", "Check active pool saturation: kubectl exec payment-router -- jcmd 1 Thread.print | grep HikariPool"),
            ("2", "Throttle non-essential batch settlement requests via API gateway feature flag `payment.throttle_batch=true`"),
            ("3", "Perform rolling restart of payment-router pods to release hung TCP sockets"),
            ("4", "Verify latency drops below 200ms on Datadog checkout latency dashboard")
        ]
    },
    {
        "id": "PROC-DB-02",
        "name": "Postgres Read-Replica Failover and Query Throttling",
        "incident_type": "database_lock",
        "success_count": 9,
        "failure_count": 2,
        "steps": [
            ("1", "Inspect pg_stat_activity for queries holding exclusive locks on orders/ledger tables"),
            ("2", "Terminate queries running longer than 30s using pg_terminate_backend(pid)"),
            ("3", "Promote hot-standby postgres replica if replication lag exceeds 10 minutes"),
            ("4", "Resume order processing and verify write IOPS stabilize")
        ]
    },
    {
        "id": "PROC-KAFKA-03",
        "name": "Kafka Rebalance Stabilization and Consumer Scale-Out",
        "incident_type": "event_backlog",
        "success_count": 12,
        "failure_count": 0,
        "steps": [
            ("1", "Increase max.poll.interval.ms to 600000 across order and notification consumers"),
            ("2", "Scale out consumer replicas to match partition count (32 partitions)"),
            ("3", "Clear dead-letter queue backlogs and trigger manual offset checkpoint commit")
        ]
    },
    {
        "id": "PROC-STRIPE-04",
        "name": "Stripe Webhook Rate-Limit Backoff and Circuit Breaker",
        "incident_type": "stripe_webhook_storm",
        "success_count": 15,
        "failure_count": 1,
        "steps": [
            ("1", "Enable Stripe circuit breaker on stripe-connector: curl -X POST localhost:8080/circuit/stripe/open"),
            ("2", "Route pending confirmations to payment-queue SQS queue for exponential backoff retry"),
            ("3", "Verify webhook 200 ACK response time returns to <50ms"),
            ("4", "Gradually close circuit breaker with 10% canary traffic")
        ]
    }
]

ACME_DOCUMENTS = [
    ("DOC-PAY-01", "Payment Router Architecture & Pool Sizing Runbook", "https://wiki.acme.corp/arch/payment-router", "architecture", "Details connection pool sizing: HikariCP max 150 connections, timeouts 3000ms."),
    ("DOC-INC-106", "Postmortem: Black Friday Payment Confirmation Delay", "https://wiki.acme.corp/postmortems/inc-106", "postmortem", "Root cause identified as stripe-connector retry storm saturating payment-router thread pool. Resolved by draining pool and enabling webhook rate limiter."),
    ("DOC-DB-02", "Postgres High-Availability & Replica Topology", "https://wiki.acme.corp/db/postgres-ha", "runbook", "Failover procedure, replica lag alerts, and batch job isolation guidelines."),
    ("DOC-KAFKA-01", "Kafka Partitioning and Consumer Group Playbook", "https://wiki.acme.corp/streaming/kafka", "playbook", "Outlines partition allocation, rebalance storms, and consumer lag mitigation.")
]

ACME_PAST_INCIDENTS = [
    {
        "id": "INC-ACME-106",
        "title": "Checkout latency is spiking and payment confirmations are delayed",
        "symptoms": "checkout latency is spiking and payment confirmations are delayed",
        "severity": "P1",
        "status": "resolved",
        "service": "checkout-service",
        "root_cause": "payment-router connection pool exhausted due to Stripe webhook retry storm",
        "procedure_id": "PROC-PAY-01",
        "people": [("Elena Rostova", "Incident Commander"), ("Marcus Chen", "Operations Lead")]
    },
    {
        "id": "INC-ACME-101",
        "title": "Stripe connector webhook retry storm saturating ingress",
        "symptoms": "Stripe webhook 504 timeouts and duplicate charge alerts",
        "severity": "P1",
        "status": "resolved",
        "service": "stripe-connector",
        "root_cause": "Unbounded retries from Stripe webhook dispatch",
        "procedure_id": "PROC-STRIPE-04",
        "people": [("Elena Rostova", "Primary Responder"), ("David Kim", "Security Engineer")]
    },
    {
        "id": "INC-ACME-102",
        "title": "Postgres replica lag causing inventory desynchronization",
        "symptoms": "Inventory stock mismatches and checkout cart aborts",
        "severity": "P2",
        "status": "resolved",
        "service": "postgres-replica",
        "root_cause": "Long-running BI exporter query blocked WAL receiver process",
        "procedure_id": "PROC-DB-02",
        "people": [("Aisha Patel", "DBA"), ("Marcus Chen", "SRE")]
    },
    {
        "id": "INC-ACME-103",
        "title": "Kafka partition rebalance loop stalling order notifications",
        "symptoms": "Email confirmation delays exceeding 45 minutes",
        "severity": "P2",
        "status": "resolved",
        "service": "kafka-cluster",
        "root_cause": "Consumer heartbeat timeout too aggressive during heavy load",
        "procedure_id": "PROC-KAFKA-03",
        "people": [("Carlos Mendez", "Streaming SRE"), ("Sarah Jenkins", "Commerce Lead")]
    },
    {
        "id": "INC-ACME-104",
        "title": "Ledger service lock contention during flash sale",
        "symptoms": "Payment authorization timeouts on debit cards",
        "severity": "P1",
        "status": "resolved",
        "service": "ledger-service",
        "root_cause": "Row-level lock deadlock on merchant balance row",
        "procedure_id": "PROC-PAY-01",
        "people": [("Benjamin Hayes", "Ledger Eng"), ("Elena Rostova", "Architect")]
    },
    {
        "id": "INC-ACME-105",
        "title": "Token vault handshake timeout under card tokenization surge",
        "symptoms": "Card entry form freezing on mobile and web storefronts",
        "severity": "P1",
        "status": "resolved",
        "service": "token-vault",
        "root_cause": "TLS renegotiation bug in vault C++ crypto library",
        "procedure_id": "PROC-PAY-01",
        "people": [("Hannah Abbott", "PCI Lead"), ("David Kim", "Security Eng")]
    }
]

# -------------------------------------------------------------
# GLOBEX DATASET: Data Platform & ML Lakehouse Stack
# -------------------------------------------------------------

GLOBEX_SERVICES = [
    # Ingestion & Streaming
    ("ingest-gateway", 1, "Go", "github.com/globex/ingest-gw", "healthy", "Receives real-time telemetry and API event logs"),
    ("kafka-event-bus", 0, "Java", "infra/kafka-core", "healthy", "Central multi-tenant Apache Kafka broker cluster"),
    ("schema-registry", 1, "Java", "infra/schema-registry", "healthy", "Avro and Protobuf schema version validator"),
    ("debezium-cdc", 1, "Java", "github.com/globex/cdc-connector", "healthy", "Captures database change data events from production DBs"),
    # Stream Processing & Transformation
    ("flink-processor", 1, "Java", "github.com/globex/flink-jobs", "healthy", "Stateful stream processing and windowed aggregations"),
    ("spark-streaming", 1, "Scala", "github.com/globex/spark-streaming", "healthy", "Micro-batch processing for financial and audit pipelines"),
    ("feature-store-writer", 2, "Python", "github.com/globex/feature-writer", "healthy", "Persists online feature vectors to Redis & Feast"),
    ("realtime-aggregates", 2, "Rust", "github.com/globex/aggregates", "healthy", "Sub-second metrics rollup for operational telemetry"),
    # Storage & Lakehouse
    ("iceberg-lakehouse", 0, "Java", "infra/iceberg-catalog", "healthy", "Apache Iceberg table catalog over MinIO / S3 storage"),
    ("clickhouse-cluster", 0, "C++", "infra/clickhouse", "healthy", "Real-time analytical column store for telemetry"),
    ("trino-query-engine", 1, "Java", "infra/trino-cluster", "healthy", "Distributed SQL engine for ad-hoc lakehouse analytics"),
    ("minio-object-store", 0, "Go", "infra/minio-storage", "healthy", "Distributed S3-compatible object storage layer"),
    ("redis-feature-cache", 1, "C", "infra/redis-feature-cache", "healthy", "Low latency key-value cache for online ML inference features"),
    # ML & Serving
    ("model-serving-api", 1, "Python", "github.com/globex/model-serving", "healthy", "Triton & FastAPI inference server for production models"),
    ("vector-indexer", 1, "Rust", "github.com/globex/vector-indexer", "healthy", "Embeds documents and streams them into FalkorDB / Milvus"),
    ("embedding-generator", 2, "Python", "github.com/globex/embeddings", "healthy", "Batch GPU embedding pipeline for text and multimodal items"),
    ("training-pipeline", 3, "Python", "github.com/globex/training-dag", "healthy", "Ray & PyTorch distributed model retraining workflow"),
    ("airflow-scheduler", 2, "Python", "infra/airflow", "healthy", "Workflow orchestrator for daily batch ETL pipelines"),
    # Governance & Monitoring
    ("amundsen-catalog", 2, "Python", "github.com/globex/data-catalog", "healthy", "Data discovery, lineage, and metadata portal"),
    ("ranger-policy-engine", 2, "Java", "infra/ranger", "healthy", "Column-level access control and GDPR masking policies"),
    ("lineage-tracker", 2, "Go", "github.com/globex/lineage", "healthy", "Graph-based data lineage tracking from source to dashboard"),
    ("prometheus-cluster", 1, "Go", "infra/prometheus", "healthy", "Metrics scraping engine for system health and cluster stats"),
    ("grafana-monitor", 2, "TypeScript", "infra/grafana", "healthy", "Operational monitoring dashboards and alert visualization"),
    ("alertmanager", 1, "Go", "infra/alertmanager", "healthy", "Alert routing, deduplication, and pager dispatch"),
    ("zookeeper-ensemble", 0, "Java", "infra/zookeeper", "healthy", "Coordination service for Kafka and ClickHouse"),
    ("etcd-config", 0, "Go", "infra/etcd", "healthy", "Distributed configuration store for cluster components"),
    ("batch-exporter", 3, "Python", "github.com/globex/batch-exporter", "healthy", "Exports compressed parquet files to cold glacier storage"),
    ("delta-sync", 2, "Rust", "github.com/globex/delta-sync", "healthy", "Synchronizes changes between Iceberg tables and ClickHouse"),
    ("query-gateway", 1, "Go", "github.com/globex/query-gw", "healthy", "Authentication and cost-based routing for analytical queries"),
    ("lakehouse-cleaner", 3, "Java", "github.com/globex/compactor", "healthy", "Runs compaction and snapshot expiration on Iceberg tables"),
    ("data-quality-guard", 2, "Python", "github.com/globex/great-expectations", "healthy", "Automated validation for incoming event payloads"),
    ("webhook-dispatcher", 2, "Go", "github.com/globex/webhooks", "healthy", "Outbound event dispatching to client destinations"),
    ("billing-meter", 2, "Rust", "github.com/globex/metering", "healthy", "Calculates compute and query byte consumption for customer billing"),
    ("admin-console", 3, "TypeScript", "github.com/globex/admin", "healthy", "Internal console for data engineers and sysadmins"),
    ("secrets-vault", 1, "Go", "infra/hashicorp-vault", "healthy", "Secrets management and dynamic credentials for pipelines")
]

GLOBEX_DEPENDENCIES = [
    ("ingest-gateway", "schema-registry"),
    ("ingest-gateway", "kafka-event-bus"),
    ("debezium-cdc", "kafka-event-bus"),
    ("debezium-cdc", "schema-registry"),
    ("flink-processor", "kafka-event-bus"),
    ("flink-processor", "minio-object-store"),
    ("flink-processor", "iceberg-lakehouse"),
    ("flink-processor", "realtime-aggregates"),
    ("spark-streaming", "kafka-event-bus"),
    ("spark-streaming", "iceberg-lakehouse"),
    ("realtime-aggregates", "clickhouse-cluster"),
    ("feature-store-writer", "kafka-event-bus"),
    ("feature-store-writer", "redis-feature-cache"),
    ("feature-store-writer", "iceberg-lakehouse"),
    ("model-serving-api", "redis-feature-cache"),
    ("model-serving-api", "vector-indexer"),
    ("vector-indexer", "embedding-generator"),
    ("vector-indexer", "minio-object-store"),
    ("query-gateway", "trino-query-engine"),
    ("query-gateway", "clickhouse-cluster"),
    ("trino-query-engine", "iceberg-lakehouse"),
    ("trino-query-engine", "ranger-policy-engine"),
    ("clickhouse-cluster", "zookeeper-ensemble"),
    ("kafka-event-bus", "zookeeper-ensemble"),
    ("iceberg-lakehouse", "minio-object-store"),
    ("airflow-scheduler", "trino-query-engine"),
    ("airflow-scheduler", "spark-streaming"),
    ("airflow-scheduler", "lakehouse-cleaner"),
    ("delta-sync", "iceberg-lakehouse"),
    ("delta-sync", "clickhouse-cluster"),
    ("data-quality-guard", "kafka-event-bus"),
    ("lineage-tracker", "amundsen-catalog"),
    ("lineage-tracker", "trino-query-engine"),
    ("prometheus-cluster", "alertmanager"),
    ("grafana-monitor", "prometheus-cluster"),
    ("grafana-monitor", "clickhouse-cluster"),
    ("billing-meter", "clickhouse-cluster")
]

GLOBEX_TEAMS = [
    ("Streaming Infrastructure Team", "Maintains Kafka, Flink, and CDC event pipelines", "#ops-streaming"),
    ("Lakehouse & Query Team", "Maintains Iceberg, Trino, ClickHouse, and MinIO", "#ops-lakehouse"),
    ("ML Platform Team", "Maintains model serving, vector indexing, and feature store", "#ops-ml"),
    ("Data Reliability SRE Team", "Maintains cluster health, Prometheus, Alertmanager, Zookeeper", "#ops-sre"),
    ("Governance & Compliance Team", "Maintains schema registry, Ranger, and Amundsen catalog", "#ops-gov")
]

GLOBEX_PEOPLE = [
    ("Alexander Wright", "Principal Streaming Architect", "alex.w@globex.io", "UTC-5", 1, "Streaming Infrastructure Team"),
    ("Sophia Martinez", "Staff MLOps Engineer", "sophia@globex.io", "UTC-8", 1, "ML Platform Team"),
    ("Tariq Al-Mansoor", "Lakehouse Platform Lead", "tariq@globex.io", "UTC+4", 1, "Lakehouse & Query Team"),
    ("Ingrid Lindholm", "ClickHouse Specialist SRE", "ingrid@globex.io", "UTC+1", 2, "Lakehouse & Query Team"),
    ("Kenji Takahashi", "Flink Streaming Specialist", "kenji@globex.io", "UTC+9", 2, "Streaming Infrastructure Team"),
    ("Dmitri Petrov", "Distributed Storage Engineer", "dmitri@globex.io", "UTC+3", 2, "Lakehouse & Query Team"),
    ("Amina Diallo", "ML Inference Engineer", "amina@globex.io", "UTC+0", 2, "ML Platform Team"),
    ("Lucas Novak", "Platform Reliability Lead", "lucas.n@globex.io", "UTC-5", 1, "Data Reliability SRE Team"),
    ("Mei Ling", "Data Governance Architect", "mei@globex.io", "UTC+8", 2, "Governance & Compliance Team"),
    ("Jordan Bell", "Zookeeper & Kafka Operator", "jordan@globex.io", "UTC-8", 2, "Data Reliability SRE Team"),
    ("Maya Angelis", "Vector Database Engineer", "maya@globex.io", "UTC-5", 2, "ML Platform Team")
]

GLOBEX_PROCEDURES = [
    {
        "id": "PROC-FLINK-01",
        "name": "Flink Checkpoint Recovery and MinIO Timeout Fix",
        "incident_type": "stream_checkpoint_failure",
        "success_count": 14,
        "failure_count": 0,
        "steps": [
            ("1", "Check checkpoint logs: kubectl logs deployment/flink-jobmanager | grep CheckpointException"),
            ("2", "Increase state.checkpoints.timeout to 15min in flink-conf.yaml"),
            ("3", "Trigger manual savepoint and restart job from last validated snapshot")
        ]
    },
    {
        "id": "PROC-CH-02",
        "name": "ClickHouse Zookeeper Session Recovery and Part Compaction",
        "incident_type": "query_node_split_brain",
        "success_count": 11,
        "failure_count": 1,
        "steps": [
            ("1", "Check system.replicas for readonly tables: clickhouse-client -q 'SELECT database, table, is_readonly FROM system.replicas WHERE is_readonly = 1'"),
            ("2", "Restart stuck Zookeeper leader and verify quorum re-election"),
            ("3", "Execute SYSTEM RESTART REPLICAS on affected ClickHouse nodes")
        ]
    }
]

GLOBEX_PAST_INCIDENTS = [
    {
        "id": "INC-GLX-201",
        "title": "Flink checkpoint timeouts causing backpressure across ingestion stream",
        "symptoms": "Flink stream backpressure 100% and MinIO 503 slowdown alerts",
        "severity": "P1",
        "status": "resolved",
        "service": "flink-processor",
        "root_cause": "MinIO object store IOPS saturation during concurrent snapshot writes",
        "procedure_id": "PROC-FLINK-01",
        "people": [("Alexander Wright", "Lead"), ("Kenji Takahashi", "Engineer")]
    },
    {
        "id": "INC-GLX-202",
        "title": "ClickHouse table readonly state due to Zookeeper timeout",
        "symptoms": "Real-time dashboards failing to query telemetry metrics",
        "severity": "P1",
        "status": "resolved",
        "service": "clickhouse-cluster",
        "root_cause": "Zookeeper JVM garbage collection pause exceeding 15 seconds",
        "procedure_id": "PROC-CH-02",
        "people": [("Ingrid Lindholm", "DBA"), ("Jordan Bell", "SRE")]
    }
]


# -------------------------------------------------------------
# SEEDING RUNNER
# -------------------------------------------------------------

def seed_tenant(tenant_id: str, clear_existing: bool = True):
    """
    Seeds a specific tenant graph with its complete topology, agents, past incidents,
    runbooks, facts, superseding relationships, and vector embeddings.
    """
    clean_tenant = tenant_id.strip().lower()
    if clean_tenant.startswith("tenant_"):
        clean_tenant = clean_tenant.replace("tenant_", "")

    if clear_existing:
        drop_tenant_graph(clean_tenant)

    # Initialize schema, range indexes, and vector indexes
    init_schema(clean_tenant)
    g = get_graph(clean_tenant)

    logger.info(f"Seeding tenant: '{clean_tenant}'...")

    if clean_tenant == "acme":
        _seed_acme(g)
    elif clean_tenant == "globex":
        _seed_globex(g)
    else:
        logger.warning(f"Unknown tenant '{clean_tenant}', seeding standard acme topology as fallback.")
        _seed_acme(g)

    logger.info(f"Successfully seeded tenant '{clean_tenant}'")


def _seed_acme(g):
    # 1. Agents
    agents = [
        ("TriageAgent", "triage", "Receives alert, creates incident/task, finds similar incidents"),
        ("InvestigatorAgent", "investigator", "Graph blast radius, root cause analysis, ownership queries"),
        ("ResponderAgent", "responder", "Procedure scoring, remediation planning, evidence path"),
        ("HistorianAgent", "historian", "Memory consolidation, creates facts, marks supersedes, updates procedures")
    ]
    for name, role, cap in agents:
        g.query(f"CREATE (:Agent {{name: '{name}', role: '{role}', capabilities: '{escape_str(cap)}'}})")

    # 2. Services
    for name, tier, lang, repo, status, desc in ACME_SERVICES:
        g.query(
            f"CREATE (:Service {{"
            f"name: '{name}', "
            f"tier: {tier}, "
            f"language: '{lang}', "
            f"repo: '{repo}', "
            f"status: '{status}', "
            f"description: '{escape_str(desc)}'"
            f"}})"
        )

    # 3. Dependencies
    for src, dst in ACME_DEPENDENCIES:
        g.query(
            f"MATCH (s1:Service {{name: '{src}'}}), (s2:Service {{name: '{dst}'}}) "
            f"CREATE (s1)-[:DEPENDS_ON]->(s2)"
        )

    # 4. Teams
    for tname, tdesc, tslack in ACME_TEAMS:
        g.query(
            f"CREATE (:Team {{"
            f"name: '{tname}', "
            f"description: '{escape_str(tdesc)}', "
            f"slack_channel: '{tslack}'"
            f"}})"
        )

    # 5. Team Ownership
    for tname, sname in ACME_TEAM_OWNERSHIP:
        g.query(
            f"MATCH (t:Team {{name: '{tname}'}}), (s:Service {{name: '{sname}'}}) "
            f"CREATE (t)-[:OWNS]->(s)"
        )

    # 6. People & Membership
    for pname, role, email, tz, lvl, tname in ACME_PEOPLE:
        g.query(
            f"MATCH (t:Team {{name: '{escape_str(tname)}'}}) "
            f"CREATE (p:Person {{"
            f"name: '{escape_str(pname)}', "
            f"role: '{escape_str(role)}', "
            f"email: '{escape_str(email)}', "
            f"timezone: '{escape_str(tz)}', "
            f"on_call_level: {lvl}"
            f"}})-[:MEMBER_OF]->(t)"
        )

    # 7. Procedures & Steps
    for proc in ACME_PROCEDURES:
        pid = proc["id"]
        pname = proc["name"]
        ptype = proc["incident_type"]
        sc = proc["success_count"]
        fc = proc["failure_count"]
        g.query(
            f"CREATE (pr:Procedure {{"
            f"id: '{pid}', "
            f"name: '{escape_str(pname)}', "
            f"incident_type: '{ptype}', "
            f"success_count: {sc}, "
            f"failure_count: {fc}"
            f"}})"
        )
        prev_step_var = None
        for order, action in proc["steps"]:
            sid = f"{pid}-STEP-{order}"
            step_query = (
                f"MATCH (pr:Procedure {{id: '{pid}'}}) "
                f"CREATE (st:Step {{id: '{sid}', order: {order}, action: '{escape_str(action)}'}}) "
            )
            if order == "1":
                step_query += "CREATE (pr)-[:FIRST_STEP]->(st)"
            else:
                step_query = (
                    f"MATCH (prev:Step {{id: '{prev_step_var}'}}), (pr:Procedure {{id: '{pid}'}}) "
                    f"CREATE (st:Step {{id: '{sid}', order: {order}, action: '{escape_str(action)}'}}) "
                    f"CREATE (prev)-[:NEXT]->(st)"
                )
            g.query(step_query)
            prev_step_var = sid

    # 8. Documents
    for did, dtitle, durl, dtype, dsum in ACME_DOCUMENTS:
        g.query(
            f"CREATE (:Document {{"
            f"id: '{did}', "
            f"title: '{escape_str(dtitle)}', "
            f"url: '{durl}', "
            f"doc_type: '{dtype}', "
            f"content_summary: '{escape_str(dsum)}'"
            f"}})"
        )

    # 9. Past Incidents with vector embeddings
    for inc in ACME_PAST_INCIDENTS:
        iid = inc["id"]
        title = inc["title"]
        symp = inc["symptoms"]
        sev = inc["severity"]
        status = inc["status"]
        sname = inc["service"]
        cause = inc["root_cause"]
        pr_id = inc["procedure_id"]

        # Generate embedding for vector search
        emb = generate_embedding(f"{title}. Symptoms: {symp}. Root cause: {cause}")
        vec_literal = to_cypher_vec(emb)

        g.query(
            f"MATCH (s:Service {{name: '{sname}'}}), (pr:Procedure {{id: '{pr_id}'}}) "
            f"CREATE (i:Incident {{"
            f"id: '{iid}', "
            f"title: '{escape_str(title)}', "
            f"symptoms: '{escape_str(symp)}', "
            f"severity: '{sev}', "
            f"status: '{status}', "
            f"root_cause: '{escape_str(cause)}', "
            f"created_at: '2026-09-15T14:22:00Z', "
            f"resolved_at: '2026-09-15T15:45:00Z', "
            f"embedding: {vec_literal}"
            f"}})-[:AFFECTED]->(s) "
            f"CREATE (i)-[:RESOLVED_BY]->(pr)"
        )

        # Link people who worked on this incident
        for pname, role in inc["people"]:
            g.query(
                f"MATCH (p:Person {{name: '{pname}'}}), (i:Incident {{id: '{iid}'}}) "
                f"CREATE (p)-[:WORKED_ON {{role: '{role}', date: '2026-09-15'}}]->(i)"
            )

        # Create historical Decision linked to Document (Provenance)
        dec_id = f"DEC-{iid}"
        g.query(
            f"MATCH (i:Incident {{id: '{iid}'}}), (doc:Document {{id: 'DOC-INC-106'}}) "
            f"CREATE (d:Decision {{"
            f"id: '{dec_id}', "
            f"summary: 'Adopted dynamic pool recycle and Stripe backoff', "
            f"rationale: 'Prevented thread starvation in payment-router', "
            f"timestamp: '2026-09-15T15:30:00Z'"
            f"}})-[:MADE_IN]->(i) "
            f"CREATE (d)-[:DERIVED_FROM]->(doc)"
        )

    # 10. Memory: Episodic, Semantic (Facts), and Superseding Links
    # Historic episode from Session 0
    g.query(
        f"MATCH (ag:Agent {{name: 'HistorianAgent'}}), (s:Service {{name: 'payment-router'}}), (i:Incident {{id: 'INC-ACME-106'}}) "
        f"CREATE (ep:Episode {{"
        f"id: 'EP-HIST-01', "
        f"session_id: 'session-archived-20260915', "
        f"content: 'Elena Rostova resolved checkout latency incident by recycling payment-router pool and tuning HikariCP.', "
        f"timestamp: '2026-09-15T16:00:00Z', "
        f"agent_role: 'historian'"
        f"}})-[:ABOUT]->(i) "
        f"CREATE (ep)-[:ABOUT]->(s) "
        f"CREATE (ag)-[:AUTHORED]->(ep)"
    )

    # Old Fact that was superseded
    old_fact_emb = to_cypher_vec(generate_embedding("payment-router max connection pool was 50 connections before Black Friday"))
    g.query(
        f"MATCH (ep:Episode {{id: 'EP-HIST-01'}}) "
        f"CREATE (f1:Fact {{"
        f"id: 'FACT-PAY-01', "
        f"statement: 'payment-router default max_pool_size was set to 50 connections', "
        f"confidence: 0.95, "
        f"valid_from: '2025-01-01T00:00:00Z', "
        f"valid_to: '2026-09-15T16:00:00Z', "
        f"source: 'DOC-PAY-01', "
        f"entity_name: 'payment-router', "
        f"embedding: {old_fact_emb}"
        f"}})-[:LEARNED_IN]->(ep)"
    )

    # Current Fact that SUPERSEDES the old fact
    new_fact_emb = to_cypher_vec(generate_embedding("payment-router max pool size is 250 connections and Stripe retry storm requires circuit breaker"))
    g.query(
        f"MATCH (ep:Episode {{id: 'EP-HIST-01'}}), (f1:Fact {{id: 'FACT-PAY-01'}}) "
        f"CREATE (f2:Fact {{"
        f"id: 'FACT-PAY-02', "
        f"statement: 'payment-router max_pool_size increased to 250 connections; Stripe retries handled via PROC-PAY-01 and PROC-STRIPE-04', "
        f"confidence: 0.99, "
        f"valid_from: '2026-09-15T16:00:00Z', "
        f"valid_to: null, "
        f"source: 'INC-ACME-106', "
        f"entity_name: 'payment-router', "
        f"embedding: {new_fact_emb}"
        f"}})-[:LEARNED_IN]->(ep) "
        f"CREATE (f2)-[:SUPERSEDES]->(f1)"
    )


def _seed_globex(g):
    # 1. Agents
    agents = [
        ("TriageAgent", "triage", "Receives alert, creates incident/task, finds similar incidents"),
        ("InvestigatorAgent", "investigator", "Graph blast radius, root cause analysis, ownership queries"),
        ("ResponderAgent", "responder", "Procedure scoring, remediation planning, evidence path"),
        ("HistorianAgent", "historian", "Memory consolidation, creates facts, marks supersedes, updates procedures")
    ]
    for name, role, cap in agents:
        g.query(f"CREATE (:Agent {{name: '{name}', role: '{role}', capabilities: '{escape_str(cap)}'}})")

    # 2. Services
    for name, tier, lang, repo, status, desc in GLOBEX_SERVICES:
        g.query(
            f"CREATE (:Service {{"
            f"name: '{name}', "
            f"tier: {tier}, "
            f"language: '{lang}', "
            f"repo: '{repo}', "
            f"status: '{status}', "
            f"description: '{escape_str(desc)}'"
            f"}})"
        )

    # 3. Dependencies
    for src, dst in GLOBEX_DEPENDENCIES:
        g.query(
            f"MATCH (s1:Service {{name: '{src}'}}), (s2:Service {{name: '{dst}'}}) "
            f"CREATE (s1)-[:DEPENDS_ON]->(s2)"
        )

    # 4. Teams
    for tname, tdesc, tslack in GLOBEX_TEAMS:
        g.query(
            f"CREATE (:Team {{"
            f"name: '{tname}', "
            f"description: '{escape_str(tdesc)}', "
            f"slack_channel: '{tslack}'"
            f"}})"
        )

    # 5. People
    for pname, role, email, tz, lvl, tname in GLOBEX_PEOPLE:
        g.query(
            f"MATCH (t:Team {{name: '{escape_str(tname)}'}}) "
            f"CREATE (p:Person {{"
            f"name: '{escape_str(pname)}', "
            f"role: '{escape_str(role)}', "
            f"email: '{escape_str(email)}', "
            f"timezone: '{escape_str(tz)}', "
            f"on_call_level: {lvl}"
            f"}})-[:MEMBER_OF]->(t)"
        )

    # 6. Procedures
    for proc in GLOBEX_PROCEDURES:
        pid = proc["id"]
        pname = proc["name"]
        ptype = proc["incident_type"]
        sc = proc["success_count"]
        fc = proc["failure_count"]
        g.query(
            f"CREATE (pr:Procedure {{"
            f"id: '{pid}', "
            f"name: '{escape_str(pname)}', "
            f"incident_type: '{ptype}', "
            f"success_count: {sc}, "
            f"failure_count: {fc}"
            f"}})"
        )
        prev_step_var = None
        for order, action in proc["steps"]:
            sid = f"{pid}-STEP-{order}"
            if order == "1":
                g.query(
                    f"MATCH (pr:Procedure {{id: '{pid}'}}) "
                    f"CREATE (st:Step {{id: '{sid}', order: {order}, action: '{escape_str(action)}'}}) "
                    f"CREATE (pr)-[:FIRST_STEP]->(st)"
                )
            else:
                g.query(
                    f"MATCH (prev:Step {{id: '{prev_step_var}'}}), (pr:Procedure {{id: '{pid}'}}) "
                    f"CREATE (st:Step {{id: '{sid}', order: {order}, action: '{escape_str(action)}'}}) "
                    f"CREATE (prev)-[:NEXT]->(st)"
                )
            prev_step_var = sid

    # 7. Past Incidents
    for inc in GLOBEX_PAST_INCIDENTS:
        iid = inc["id"]
        title = inc["title"]
        symp = inc["symptoms"]
        sev = inc["severity"]
        status = inc["status"]
        sname = inc["service"]
        cause = inc["root_cause"]
        pr_id = inc["procedure_id"]
        emb = generate_embedding(f"{title}. Symptoms: {symp}. Root cause: {cause}")
        vec_literal = to_cypher_vec(emb)

        g.query(
            f"MATCH (s:Service {{name: '{sname}'}}), (pr:Procedure {{id: '{pr_id}'}}) "
            f"CREATE (i:Incident {{"
            f"id: '{iid}', "
            f"title: '{escape_str(title)}', "
            f"symptoms: '{escape_str(symp)}', "
            f"severity: '{sev}', "
            f"status: '{status}', "
            f"root_cause: '{escape_str(cause)}', "
            f"created_at: '2026-08-20T10:00:00Z', "
            f"resolved_at: '2026-08-20T11:15:00Z', "
            f"embedding: {vec_literal}"
            f"}})-[:AFFECTED]->(s) "
            f"CREATE (i)-[:RESOLVED_BY]->(pr)"
        )
        for pname, role in inc["people"]:
            g.query(
                f"MATCH (p:Person {{name: '{pname}'}}), (i:Incident {{id: '{iid}'}}) "
                f"CREATE (p)-[:WORKED_ON {{role: '{role}', date: '2026-08-20'}}]->(i)"
            )


def seed_all_tenants():
    """Seeds both default tenants: acme and globex."""
    for t in settings.tenant_list:
        seed_tenant(t, clear_existing=True)
