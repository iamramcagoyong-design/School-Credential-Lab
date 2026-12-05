-- Laboratory 6 - Part 1: Database setup (used by Labs 6, 7 and 8)
CREATE DATABASE IF NOT EXISTS school_credentials CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE school_credentials;

CREATE TABLE user (
  userid INT AUTO_INCREMENT PRIMARY KEY,
  emailaddress VARCHAR(100) NOT NULL UNIQUE,
  password BLOB NOT NULL,                       -- stores a password_hash() value, never plain text
  status TINYINT(1) NOT NULL DEFAULT 1
) ENGINE=InnoDB;

CREATE TABLE userinfo (
  userinfoid INT AUTO_INCREMENT PRIMARY KEY,
  userid INT NOT NULL,
  idno VARCHAR(45) NOT NULL UNIQUE,
  fullname TEXT,
  bdate DATE,
  yeargraduated VARCHAR(45),
  programcode VARCHAR(45),
  datecreated DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (userid) REFERENCES user(userid)
) ENGINE=InnoDB;

CREATE TABLE credentials_request (
  requestedid INT AUTO_INCREMENT PRIMARY KEY,
  userid INT NOT NULL,
  idno VARCHAR(45),
  fullname TEXT,
  mobileno TEXT,
  messengername TEXT,
  yeargraduated VARCHAR(45),
  programcode VARCHAR(45),
  comments LONGTEXT,
  status VARCHAR(45) NOT NULL DEFAULT 'pending',  -- pending, processing, scheduled, claimed
  scheduleddate DATETIME NULL,
  remarks LONGTEXT,
  claimeddate DATETIME NULL,
  claimedacknowledge TINYINT(1) NOT NULL DEFAULT 0,
  daterequested DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (userid) REFERENCES user(userid)
) ENGINE=InnoDB;

CREATE TABLE credentials_doc (
  docid INT AUTO_INCREMENT PRIMARY KEY,
  document TEXT,
  fee DECIMAL(10,2),
  datecreated DATETIME DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE credentials_request_type (
  typeid INT AUTO_INCREMENT PRIMARY KEY,
  typename TEXT,
  datecreated DATETIME DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE credentials_request_type_doc (
  id INT AUTO_INCREMENT PRIMARY KEY,
  typeid INT NOT NULL,
  credentials_docs TEXT,
  FOREIGN KEY (typeid) REFERENCES credentials_request_type(typeid)
) ENGINE=InnoDB;

-- NOTE: the column name "requestidid" is spelled exactly as in the lab sheet.
CREATE TABLE credentials_request_purpose (
  requestpurposeid INT AUTO_INCREMENT PRIMARY KEY,
  requestidid INT NOT NULL,
  typeid INT NOT NULL,
  FOREIGN KEY (requestidid) REFERENCES credentials_request(requestedid),
  FOREIGN KEY (typeid) REFERENCES credentials_request_type(typeid)
) ENGINE=InnoDB;

CREATE TABLE credentials_request_document (
  requestdocumentid INT AUTO_INCREMENT PRIMARY KEY,
  requestpurposeid INT NOT NULL,
  docid INT NOT NULL,
  fee DECIMAL(10,2),
  FOREIGN KEY (requestpurposeid) REFERENCES credentials_request_purpose(requestpurposeid),
  FOREIGN KEY (docid) REFERENCES credentials_doc(docid)
) ENGINE=InnoDB;

-- Figure 1
INSERT INTO credentials_doc (document, fee) VALUES
('Certified True Copy of Documents (Authenticate)', 100.00),
('Transcript of Records (TOR)', 150.00),
('Diploma/Certificate of Graduation', 0.00),
('Certification, Authentication, and Verification (CAV-Local)', 0.00),
('Certification, Authentication, and Verification (CAV-Abroad)', 0.00),
('General Weighted Average (GWA-Graduates only)', 0.00),
('Completed Academic Requirements-CAR (Post-Graduate Degree only)', 0.00),
('Ladderized Certificate', 0.00),
('PD 907 (Graduate with LATIN honors only)', 0.00),
('RLE (Nursing only)', 0.00),
('Honorable Dismissal', 0.00),
('Good Moral Certificate', 0.00);

-- Figure 2
INSERT INTO credentials_request_type (typename) VALUES
('Employment/Reference'),
('Board Examination'),
('Further Studies (Post-Graduate Degree Only)'),
('Foreign Credentials Verification (NCLEX, SPANTRAN, WES, ETC.)');

-- Figure 3
INSERT INTO credentials_request_type_doc (typeid, credentials_docs) VALUES
(1, '1,2,4,5,6,7,8,9,10,3'),
(2, '1,2,3,4'),
(3, '1,2,3,4,5,6,7,8,9,10,11,12'),
(4, '1,2,3,4,5,6,7,8,9,10,11,12');
-- The registrar account is created by running api/seed_registrar.php once.
