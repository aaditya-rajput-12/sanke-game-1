import os
from flask import Flask, request, jsonify, send_from_directory
from flask_jwt_extended import (
    JWTManager, create_access_token, jwt_required, get_jwt_identity
)
from flask_sqlalchemy import SQLAlchemy
from passlib.hash import pbkdf2_sha256
from models import db, User, Score
from sqlalchemy.exc import IntegrityError

app = Flask(__name__, static_folder='../frontend', static_url_path='/')
# Config from env vars (docker-compose sets DATABASE_URL and JWT_SECRET_KEY)
app.config['SQLALCHEMY_DATABASE_URI'] = os.getenv('DATABASE_URL', 'mysql+pymysql://root:password@mysql_db:3306/snake')
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False
app.config['JWT_SECRET_KEY'] = os.getenv('JWT_SECRET_KEY', 'super-secret-key')

db.init_app(app)
jwt = JWTManager(app)

@app.before_first_request
def create_tables():
    db.create_all()

# Serve frontend index (if nginx isn't used)
@app.route('/', defaults={'path': ''})
@app.route('/<path:path>')
def serve_frontend(path):
    # let nginx handle in production; this fallback serves static files if needed
    if path != "" and os.path.exists(os.path.join(app.static_folder, path)):
        return send_from_directory(app.static_folder, path)
    return send_from_directory(app.static_folder, 'index.html')

# Auth routes
@app.route('/api/auth/register', methods=['POST'])
def register():
    data = request.get_json() or {}
    username = data.get('username')
    password = data.get('password')
    if not username or not password:
        return jsonify({'msg': 'Missing username or password'}), 400
    password_hash = pbkdf2_sha256.hash(password)
    user = User(username=username, password_hash=password_hash)
    try:
        db.session.add(user)
        db.session.commit()
    except IntegrityError:
        db.session.rollback()
        return jsonify({'msg': 'User exists'}), 400
    return jsonify({'msg': 'User created'}), 201

@app.route('/api/auth/login', methods=['POST'])
def login():
    data = request.get_json() or {}
    username = data.get('username')
    password = data.get('password')
    if not username or not password:
        return jsonify({'msg': 'Missing username or password'}), 400
    user = User.query.filter_by(username=username).first()
    if not user or not pbkdf2_sha256.verify(password, user.password_hash):
        return jsonify({'msg': 'Bad credentials'}), 401
    access_token = create_access_token(identity=user.id)
    return jsonify({'access_token': access_token, 'username': user.username}), 200

# Score routes
@app.route('/api/score', methods=['POST'])
@jwt_required()
def submit_score():
    user_id = get_jwt_identity()
    data = request.get_json() or {}
    score_val = data.get('score')
    if score_val is None:
        return jsonify({'msg': 'No score provided'}), 400
    try:
        score = Score(user_id=user_id, score=int(score_val))
        db.session.add(score)
        db.session.commit()
    except Exception as e:
        db.session.rollback()
        return jsonify({'msg': 'DB error', 'error': str(e)}), 500
    return jsonify({'msg': 'Score submitted'}), 201

@app.route('/api/leaderboard', methods=['GET'])
def leaderboard():
    try:
        top_n = int(request.args.get('n', 10))
    except ValueError:
        top_n = 10
    results = db.session.query(Score, User).join(User, Score.user_id == User.id).order_by(Score.score.desc()).limit(top_n).all()
    data = [
        {'username': u.username, 'score': s.score, 'played_at': s.played_at.isoformat()}
        for s, u in results
    ]
    return jsonify(data), 200

@app.route('/api/user/scores', methods=['GET'])
@jwt_required()
def user_scores():
    user_id = get_jwt_identity()
    scores = Score.query.filter_by(user_id=user_id).order_by(Score.played_at.desc()).limit(50).all()
    return jsonify([{'score': s.score, 'played_at': s.played_at.isoformat()} for s in scores])

if __name__ == '__main__':
    # Use 0.0.0.0 so docker can map the port
    app.run(host='0.0.0.0', port=5000)
