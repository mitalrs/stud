from flask import Flask, request, jsonify, render_template
import mysql.connector
from mysql.connector import Error

app = Flask(__name__)

# ── Database configuration ────────────────────────────────────────────────────
DB_CONFIG = {
    "host": "localhost",
    "user": "root",          # change if your MySQL user is different
    "password": "m",   # change to your MySQL password
    "database": "student_db"
}


def get_connection():
    """Return a live MySQL connection."""
    return mysql.connector.connect(**DB_CONFIG)


def init_db():
    """Create the database and students table if they don't exist."""
    # Connect without specifying the database first
    cfg = {k: v for k, v in DB_CONFIG.items() if k != "database"}
    conn = mysql.connector.connect(**cfg)
    cursor = conn.cursor()

    cursor.execute("CREATE DATABASE IF NOT EXISTS student_db")
    cursor.execute("USE student_db")
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS students (
            id         INT AUTO_INCREMENT PRIMARY KEY,
            full_name  VARCHAR(100) NOT NULL,
            roll_no    VARCHAR(50)  NOT NULL UNIQUE,
            department VARCHAR(50)  NOT NULL,
            email      VARCHAR(100) NOT NULL,
            phone      VARCHAR(15),
            year       VARCHAR(10)  NOT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    """)
    conn.commit()
    cursor.close()
    conn.close()
    print("Database initialised successfully.")


# ── Routes ────────────────────────────────────────────────────────────────────

@app.route("/")
def index():
    return render_template("index.html")


# READ all students (with optional search)
@app.route("/api/students", methods=["GET"])
def get_students():
    search = request.args.get("search", "").strip()
    try:
        conn = get_connection()
        cursor = conn.cursor(dictionary=True)
        if search:
            like = f"%{search}%"
            cursor.execute("""
                SELECT id, full_name, roll_no, department, email, phone, year
                FROM students
                WHERE full_name  LIKE %s
                   OR roll_no    LIKE %s
                   OR department LIKE %s
                   OR email      LIKE %s
                ORDER BY id
            """, (like, like, like, like))
        else:
            cursor.execute(
                "SELECT id, full_name, roll_no, department, email, phone, year "
                "FROM students ORDER BY id"
            )
        students = cursor.fetchall()
        return jsonify({"success": True, "data": students, "count": len(students)})
    except Error as e:
        return jsonify({"success": False, "message": str(e)}), 500
    finally:
        cursor.close()
        conn.close()


# CREATE a new student
@app.route("/api/students", methods=["POST"])
def add_student():
    data = request.get_json()
    required = ["full_name", "roll_no", "department", "email", "year"]
    for field in required:
        if not data.get(field, "").strip():
            return jsonify({"success": False, "message": f"{field} is required."}), 400
    try:
        conn = get_connection()
        cursor = conn.cursor()
        cursor.execute("""
            INSERT INTO students (full_name, roll_no, department, email, phone, year)
            VALUES (%s, %s, %s, %s, %s, %s)
        """, (
            data["full_name"].strip(),
            data["roll_no"].strip(),
            data["department"].strip(),
            data["email"].strip(),
            data.get("phone", "").strip(),
            data["year"].strip()
        ))
        conn.commit()
        new_id = cursor.lastrowid
        return jsonify({"success": True, "message": "Student added successfully.", "id": new_id}), 201
    except mysql.connector.IntegrityError:
        return jsonify({"success": False, "message": "Roll number already exists."}), 409
    except Error as e:
        return jsonify({"success": False, "message": str(e)}), 500
    finally:
        cursor.close()
        conn.close()


# UPDATE an existing student
@app.route("/api/students/<int:student_id>", methods=["PUT"])
def update_student(student_id):
    data = request.get_json()
    required = ["full_name", "roll_no", "department", "email", "year"]
    for field in required:
        if not data.get(field, "").strip():
            return jsonify({"success": False, "message": f"{field} is required."}), 400
    try:
        conn = get_connection()
        cursor = conn.cursor()
        cursor.execute("""
            UPDATE students
            SET full_name=%s, roll_no=%s, department=%s, email=%s, phone=%s, year=%s
            WHERE id=%s
        """, (
            data["full_name"].strip(),
            data["roll_no"].strip(),
            data["department"].strip(),
            data["email"].strip(),
            data.get("phone", "").strip(),
            data["year"].strip(),
            student_id
        ))
        conn.commit()
        if cursor.rowcount == 0:
            return jsonify({"success": False, "message": "Student not found."}), 404
        return jsonify({"success": True, "message": "Student updated successfully."})
    except mysql.connector.IntegrityError:
        return jsonify({"success": False, "message": "Roll number already exists."}), 409
    except Error as e:
        return jsonify({"success": False, "message": str(e)}), 500
    finally:
        cursor.close()
        conn.close()


# DELETE a student
@app.route("/api/students/<int:student_id>", methods=["DELETE"])
def delete_student(student_id):
    try:
        conn = get_connection()
        cursor = conn.cursor()
        cursor.execute("DELETE FROM students WHERE id = %s", (student_id,))
        conn.commit()
        if cursor.rowcount == 0:
            return jsonify({"success": False, "message": "Student not found."}), 404
        return jsonify({"success": True, "message": "Student deleted successfully."})
    except Error as e:
        return jsonify({"success": False, "message": str(e)}), 500
    finally:
        cursor.close()
        conn.close()


# ── Entry point ───────────────────────────────────────────────────────────────
if __name__ == "__main__":
    init_db()
    app.run(debug=True, port=5000)
