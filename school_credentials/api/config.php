<?php
// Central configuration. Edit the DB credentials to match your XAMPP/WAMP setup.
date_default_timezone_set('Asia/Manila');

const DB_HOST = 'localhost';
const DB_NAME = 'school_credentials';
const DB_USER = 'root';
const DB_PASS = '';

// Accounts with these email addresses are treated as registrar (the user table has no role column).
const REGISTRAR_EMAILS = ['registrar@school.edu'];

// Request schedule (Lab 7, Part 4): Monday(1) to Thursday(4), 08:00 to 17:00
const OPEN_DAYS  = [1, 2, 3, 4];
const OPEN_START = '08:00';
const OPEN_END   = '17:00';
