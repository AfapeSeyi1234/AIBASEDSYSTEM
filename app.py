import os
from flask import Flask, request, jsonify, session
from flask_sqlalchemy import SQLAlchemy
from flask_bcrypt import Bcrypt
from flask_cors import CORS
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

# --- DATABASE CONFIGURATION ---
DB_USER = "postgres"
DB_PASSWORD = "AIbased"
DB_HOST = "localhost"
DB_PORT = "5432"
DB_NAME = "babcock_db"

app = Flask(__name__)
app.config['SECRET_KEY'] = os.getenv('SECRET_KEY', 'dev-secret-key')
app.config['SQLALCHEMY_DATABASE_URI'] = f'postgresql://{DB_USER}:{DB_PASSWORD}@{DB_HOST}:{DB_PORT}/{DB_NAME}'
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False

# Initialize extensions
db = SQLAlchemy(app)
bcrypt = Bcrypt(app)

# Explicit CORS configuration for credentials
CORS(app, supports_credentials=True, origins=["http://localhost:5500", "http://127.0.0.1:5500", "http://localhost:3000", "null"]) # Added null origin for file://

# Session cookie configuration for local cross-origin
app.config.update(
    SESSION_COOKIE_SAMESITE='None', # Required for cross-origin (port mismatch)
    SESSION_COOKIE_HTTPONLY=True,
    SESSION_COOKIE_SECURE=True, # Allowed on localhost: HTTP
)

# Admin Model
class Admin(db.Model):
    __tablename__ = 'administrator'
    id = db.Column(db.Integer, primary_key=True)
    first_name = db.Column(db.String(50), nullable=False)
    last_name = db.Column(db.String(50), nullable=False)
    email = db.Column(db.String(120), unique=True, nullable=False)
    department = db.Column(db.String(100), nullable=False)
    password = db.Column(db.String(255), nullable=False)
    avatar = db.Column(db.Text, nullable=True) # Changed to Text for Base64 storage
    otp = db.Column(db.String(10), nullable=True)

    def to_dict(self):
        return {
            "id": self.id,
            "first_name": self.first_name,
            "last_name": self.last_name,
            "email": self.email,
            "department": self.department,
            "avatar": self.avatar
        }

# Initial database creation
with app.app_context():
    db.create_all()

@app.route('/api/health', methods=['GET'])
def health_check():
    return jsonify({"status": "ok"}), 200

@app.route('/api/signup', methods=['POST'])
def signup():
    data = request.json
    
    # Check if admin already exists
    if Admin.query.filter_by(email=data.get('email')).first():
        return jsonify({"error": "Email already registered"}), 400
    
    # Hash password
    hashed_password = bcrypt.generate_password_hash(data.get('password')).decode('utf-8')
    
    # Create new admin
    new_admin = Admin(
        first_name=data.get('firstName'),
        last_name=data.get('lastName'),
        email=data.get('email'),
        department=data.get('department'),
        password=hashed_password
    )
    
    try:
        db.session.add(new_admin)
        db.session.commit()
        return jsonify({"message": "Admin registered successfully"}), 201
    except Exception as e:
        db.session.rollback()
        return jsonify({"error": str(e)}), 500

@app.route('/api/login', methods=['POST'])
def login():
    data = request.json
    email = data.get('email')
    password = data.get('password')
    
    admin = Admin.query.filter_by(email=email).first()
    
    if admin and bcrypt.check_password_hash(admin.password, password):
        session['user_id'] = admin.id
        session['user_email'] = admin.email
        return jsonify({
            "message": "Login successful",
            "user": admin.to_dict()
        }), 200
    
    return jsonify({"error": "Invalid email or password"}), 401

@app.route('/api/logout', methods=['POST'])
def logout():
    session.clear()
    return jsonify({"message": "Logged out successfully"}), 200

@app.route('/api/profile', methods=['GET'])
def get_profile():
    if 'user_id' not in session:
        return jsonify({"error": "Unauthorized"}), 401
    
    admin = db.session.get(Admin, session['user_id'])
    if not admin:
        return jsonify({"error": "Admin not found"}), 404
        
    return jsonify(admin.to_dict()), 200

@app.route('/api/profile/update', methods=['POST'])
def update_profile():
    if 'user_id' not in session:
        return jsonify({"error": "Unauthorized"}), 401
    
    data = request.json
    admin = db.session.get(Admin, session['user_id'])
    
    if not admin:
        return jsonify({"error": "Admin not found"}), 404
    
    admin.first_name = data.get('firstName', admin.first_name)
    admin.last_name = data.get('lastName', admin.last_name)
    admin.department = data.get('department', admin.department)
    
    new_email = data.get('email', admin.email)
    if new_email != admin.email:
        # Check if email is already taken
        existing_admin = Admin.query.filter_by(email=new_email).first()
        if existing_admin:
            return jsonify({"error": "Email already in use"}), 400
        admin.email = new_email
    
    try:
        db.session.commit()
        return jsonify({"message": "Profile updated successfully", "user": admin.to_dict()}), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({"error": str(e)}), 500

@app.route('/api/profile/password', methods=['POST'])
def update_password():
    if 'user_id' not in session:
        return jsonify({"error": "Unauthorized"}), 401
    
    data = request.json
    admin = db.session.get(Admin, session['user_id'])
    
    current_password = data.get('currentPassword')
    new_password = data.get('newPassword')
    
    if not bcrypt.check_password_hash(admin.password, current_password):
        return jsonify({"error": "Incorrect current password"}), 400
    
    admin.password = bcrypt.generate_password_hash(new_password).decode('utf-8')
    
    try:
        db.session.commit()
        return jsonify({"message": "Password updated successfully"}), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({"error": str(e)}), 500

@app.route('/api/profile/upload-avatar', methods=['POST'])
def upload_avatar():
    if 'user_id' not in session:
        return jsonify({"error": "Unauthorized"}), 401
    
    data = request.json
    admin = db.session.get(Admin, session['user_id'])
    
    admin.avatar = data.get('avatar') # Expecting base64 string
    
    try:
        db.session.commit()
        return jsonify({"message": "Avatar updated successfully", "avatar": admin.avatar}), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({"error": str(e)}), 500

@app.route('/api/dashboard', methods=['GET'])
def dashboard_data():
    if 'user_id' not in session:
        return jsonify({"error": "Unauthorized"}), 401
    
    # Return some mock data for the dashboard for now
    return jsonify({
        "stats": {
            "total_meals": 5842,
            "expected_students": 6120,
            "risk_level": "Low"
        }
    }), 200

if __name__ == '__main__':
    app.run(debug=True, port=5000)
