# School Credentials Request Form (Labs 6-8)

## Setup (XAMPP / WAMP / Laragon)
1. Copy this folder to `htdocs/school_credentials`.
2. In phpMyAdmin, import `database/school_credentials.sql`.
3. Edit DB credentials in `api/config.php` if needed.
4. Open `http://localhost/school_credentials/api/seed_registrar.php` once, then delete that file.
   Registrar login: `registrar@school.edu` / `Registrar@123`.
5. Open `http://localhost/school_credentials/register.html` to create an alumni account, then log in at `index.html`.

## Design patterns used
- Creational: Singleton (`Database.php`)
- Structural: Repository / Facade (`RequestRepository.php`)
- Behavioral: State/Strategy (`StatusWorkflow.php` - allowed status changes per tab)

## Flow
Lab 6: register.html, index.html -> api/auth.php
Lab 7: credentials_request_form.html -> api/request.php (Mon-Thu 8AM-5PM enforced on the server)
Lab 8: registrar.html -> api/registrar.php. The student status panel refreshes every 15 seconds.
