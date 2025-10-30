-- Creates the asset_management database and a SQL login for the app.
-- Run this using Windows Authentication (sqlcmd -E) against the ASSETDB instance.

CREATE DATABASE asset_management;
GO

-- Create a SQL login 'nodeapp' with a password (change password if you prefer)
CREATE LOGIN nodeapp WITH PASSWORD = 'NodeP@ss2025!';
GO

USE asset_management;
GO

CREATE USER nodeapp FOR LOGIN nodeapp;
GO

ALTER ROLE db_owner ADD MEMBER nodeapp;
GO

-- Confirm
SELECT DB_NAME() AS DatabaseName;
SELECT SUSER_SNAME() AS CurrentLogin;
SELECT name, type_desc FROM sys.database_principals WHERE name = 'nodeapp';
GO