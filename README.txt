Student Record Manager
======================
Made by: Mital
Tech used: Python (Flask), MySQL, HTML, CSS, JavaScript


HOW TO RUN
----------

1. Make sure MySQL is installed and running.
   If not, start it with:
     sudo service mysql start

2. Open app.py and change the DB password to match yours:

     DB_CONFIG = {
         "host": "localhost",
         "user": "root",
         "password": "",     <-- put your mysql password here
         "database": "student_db"
     }

   If your MySQL has no password (default on most fresh installs), just leave it blank.

3. Install the required libraries:
     pip install -r requirements.txt

4. Run the app:
     python3 app.py

5. Open your browser and go to:
     http://localhost:5000

Note: You don't need to create the database manually. The app creates it automatically on first run.


PROJECT FILES
-------------

app.py              - main backend file (Flask server + database logic)
templates/index.html - the webpage
static/css/style.css - styling
static/js/main.js   - handles add/edit/delete from the browser side
requirements.txt    - libraries needed


WHAT IT CAN DO
--------------

- Add, edit, and delete student records
- Search students by name, roll number, department or email
- Prevents duplicate roll numbers
- Shows success/error messages after each action


COMMON ERRORS
-------------

"Access denied" error
  - Wrong password in DB_CONFIG, fix it in app.py

Flask not found
  - Run: pip install -r requirements.txt

Can't connect to MySQL
  - MySQL isn't running. Run: sudo service mysql start

Port 5000 busy
  - Change port in the last line of app.py:
      app.run(debug=True, port=5001)
    Then go to http://localhost:5001
