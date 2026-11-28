CREATE TABLE tenants(id CHAR(36) PRIMARY KEY,name VARCHAR(200) NOT NULL);
CREATE TABLE users(id CHAR(36) PRIMARY KEY,tenant_id CHAR(36) NOT NULL,display_name VARCHAR(200) NOT NULL,FOREIGN KEY(tenant_id) REFERENCES tenants(id));
CREATE TABLE memberships(user_id CHAR(36),tenant_id CHAR(36),PRIMARY KEY(user_id,tenant_id),FOREIGN KEY(user_id) REFERENCES users(id),FOREIGN KEY(tenant_id) REFERENCES tenants(id));
CREATE TABLE cases(id CHAR(36) PRIMARY KEY,tenant_id CHAR(36) NOT NULL,revision INT NOT NULL DEFAULT 0,created_at VARCHAR(40) NOT NULL,FOREIGN KEY(tenant_id) REFERENCES tenants(id));
CREATE TABLE case_permissions(case_id CHAR(36),user_id CHAR(36),can_read BOOLEAN NOT NULL,can_append BOOLEAN NOT NULL,PRIMARY KEY(case_id,user_id),FOREIGN KEY(case_id) REFERENCES cases(id),FOREIGN KEY(user_id) REFERENCES users(id));
CREATE TABLE events(case_id CHAR(36),event_id CHAR(36),sequence INT NOT NULL,expected_revision INT NOT NULL,idempotency_key VARCHAR(200) NOT NULL,payload JSON NOT NULL,created_at VARCHAR(40) NOT NULL,PRIMARY KEY(case_id,event_id),UNIQUE KEY idempotency(case_id,idempotency_key),FOREIGN KEY(case_id) REFERENCES cases(id));
CREATE TABLE revisions(case_id CHAR(36) PRIMARY KEY,revision INT NOT NULL,FOREIGN KEY(case_id) REFERENCES cases(id));
CREATE TABLE anchors(case_id CHAR(36),anchor_id CHAR(36),kind VARCHAR(120),claimed_at VARCHAR(40),received_at VARCHAR(40),payload JSON,PRIMARY KEY(case_id,anchor_id),FOREIGN KEY(case_id) REFERENCES cases(id));
CREATE TABLE audit(tenant_id CHAR(36),user_id CHAR(36),case_id CHAR(36),operation VARCHAR(80),created_at VARCHAR(40));
