-- 학사관리 전용 Oracle 계정 생성 (SYSTEM 등 DBA 계정으로 1회 실행)
-- 실행 예: sqlplus system/<SYSTEM비밀번호>@localhost:1521/XE @db/create_user.sql
CREATE USER haksa IDENTIFIED BY haksa
  DEFAULT TABLESPACE users
  TEMPORARY TABLESPACE temp
  QUOTA UNLIMITED ON users;

GRANT CREATE SESSION, CREATE TABLE, CREATE SEQUENCE, CREATE VIEW TO haksa;

-- 테이블·시퀀스는 백엔드 첫 실행 시 JPA(ddl-auto=update)가 자동 생성하고 예시 데이터를 넣는다.
EXIT;
