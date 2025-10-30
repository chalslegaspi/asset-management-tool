``` 
Instructions to migrate SQLite -> MSSQL (local dev)

1) Prepare SQL Server:
   - Ensure SQL Server instance is running and reachable on the address/port you will use.
   - Create the target database (if you prefer, the migration script will create tables but not the DB itself).
     Example using sqlcmd (replace credentials):
       sqlcmd -S tcp:127.0.0.1,1433 -U sa -P 'YourStrong!Passw0rd' -Q "CREATE DATABASE mydb;"

   - (Optional) Create a dedicated SQL login and user for the app:
       sqlcmd -S tcp:127.0.0.1,1433 -U sa -P '<sa-password>' -Q "CREATE LOGIN nodeapp WITH PASSWORD = 'NodeP@ss2025!'; CREATE DATABASE mydb; USE mydb; CREATE USER nodeapp FOR LOGIN nodeapp; ALTER ROLE db_owner ADD MEMBER nodeapp;"

2) Configure backend/.env:
   - Copy backend/.env.example -> backend/.env and fill DB_USER/DB_PASSWORD/DB_DATABASE etc.

3) Install required packages (run from repo root):
   cd backend
   npm install mssql sqlite3 dotenv

4) Test connection:
   node backend/test-mssql-connection.js

5) Run migration:
   node backend/migrate_sqlite_to_mssql.js
   - Script reads backend/assets_test.db (path set by SQLITE_DB_PATH env)
   - It will create tables (if not exist) and copy rows in batches.

6) Start the app against SQL Server:
   - Update your server code to use backend/db/mssql.js instead of sqlite where needed.
   - Start server:
     # from repo root or backend
     node backend/server.js

Notes:
 - The migration script is conservative: it will not delete data, and it reads sqlite only.
 - Keep a backup of your SQLite file before running migration.
 - For production usage, clean up logins and set secure passwords; set DB_ENCRYPT=true and configure certs.