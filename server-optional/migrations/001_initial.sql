CREATE TABLE tenants (
  id CHAR(36) PRIMARY KEY,
  name VARCHAR(200) NOT NULL,
  created_at VARCHAR(40) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE users (
  id CHAR(36) PRIMARY KEY,
  tenant_id CHAR(36) NOT NULL,
  display_name VARCHAR(200) NOT NULL,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  CONSTRAINT fk_users_tenant FOREIGN KEY (tenant_id) REFERENCES tenants(id),
  INDEX idx_users_tenant (tenant_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE memberships (
  user_id CHAR(36) NOT NULL,
  tenant_id CHAR(36) NOT NULL,
  role VARCHAR(80) NOT NULL,
  PRIMARY KEY (user_id, tenant_id),
  CONSTRAINT fk_memberships_user FOREIGN KEY (user_id) REFERENCES users(id),
  CONSTRAINT fk_memberships_tenant FOREIGN KEY (tenant_id) REFERENCES tenants(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE cases (
  id CHAR(36) PRIMARY KEY,
  tenant_id CHAR(36) NOT NULL,
  revision INT NOT NULL DEFAULT 0,
  created_at VARCHAR(40) NOT NULL,
  CONSTRAINT fk_cases_tenant FOREIGN KEY (tenant_id) REFERENCES tenants(id),
  INDEX idx_cases_tenant (tenant_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE case_permissions (
  case_id CHAR(36) NOT NULL,
  user_id CHAR(36) NOT NULL,
  can_read BOOLEAN NOT NULL,
  can_append BOOLEAN NOT NULL,
  PRIMARY KEY (case_id, user_id),
  CONSTRAINT fk_case_permissions_case FOREIGN KEY (case_id) REFERENCES cases(id),
  CONSTRAINT fk_case_permissions_user FOREIGN KEY (user_id) REFERENCES users(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE events (
  case_id CHAR(36) NOT NULL,
  event_id CHAR(36) NOT NULL,
  sequence INT NOT NULL,
  expected_revision INT NOT NULL,
  idempotency_key VARCHAR(200) NOT NULL,
  payload JSON NOT NULL,
  created_at VARCHAR(40) NOT NULL,
  PRIMARY KEY (case_id, event_id),
  UNIQUE KEY uniq_case_idempotency (case_id, idempotency_key),
  UNIQUE KEY uniq_case_sequence (case_id, sequence),
  CONSTRAINT fk_events_case FOREIGN KEY (case_id) REFERENCES cases(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE revisions (
  case_id CHAR(36) PRIMARY KEY,
  revision INT NOT NULL,
  CONSTRAINT fk_revisions_case FOREIGN KEY (case_id) REFERENCES cases(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE anchors (
  case_id CHAR(36) NOT NULL,
  anchor_id CHAR(36) NOT NULL,
  kind VARCHAR(120) NOT NULL,
  claimed_at VARCHAR(40) NULL,
  received_at VARCHAR(40) NOT NULL,
  payload JSON NOT NULL,
  PRIMARY KEY (case_id, anchor_id),
  INDEX idx_anchors_kind (case_id, kind),
  CONSTRAINT fk_anchors_case FOREIGN KEY (case_id) REFERENCES cases(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE audit (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  tenant_id CHAR(36) NOT NULL,
  user_id CHAR(36) NOT NULL,
  case_id CHAR(36) NULL,
  operation VARCHAR(80) NOT NULL,
  created_at VARCHAR(40) NOT NULL,
  INDEX idx_audit_tenant_case (tenant_id, case_id),
  CONSTRAINT fk_audit_tenant FOREIGN KEY (tenant_id) REFERENCES tenants(id),
  CONSTRAINT fk_audit_user FOREIGN KEY (user_id) REFERENCES users(id),
  CONSTRAINT fk_audit_case FOREIGN KEY (case_id) REFERENCES cases(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Development/service-account bootstrap for the origin-secret deployment model.
-- Replace these identities during organization-specific provisioning if a different
-- service user or tenant model is required. The origin secret remains a separate secret.
INSERT INTO tenants(id,name,created_at) VALUES
  ('00000000-0000-4000-8000-000000000001','CIRN service tenant',UTC_TIMESTAMP());
INSERT INTO users(id,tenant_id,display_name,active) VALUES
  ('00000000-0000-4000-8000-000000000000','00000000-0000-4000-8000-000000000001','CIRN sync service',TRUE);
INSERT INTO memberships(user_id,tenant_id,role) VALUES
  ('00000000-0000-4000-8000-000000000000','00000000-0000-4000-8000-000000000001','SERVICE');
