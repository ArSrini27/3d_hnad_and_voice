from flask import Flask, render_template, request, jsonify
from gesture_recognition import recognize_gesture
import cv2
import numpy as np
import base64

app = Flask(__name__)

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/predict_gesture', methods=['POST'])
def predict_gesture():
    try:
        data_url = request.json['image']
        header, encoded = data_url.split(',', 1)
        decoded = base64.b64decode(encoded)
        np_img = np.frombuffer(decoded, np.uint8)
        frame = cv2.imdecode(np_img, cv2.IMREAD_COLOR)

        gesture = recognize_gesture(frame)
        return jsonify({'gesture': gesture})
    except Exception as e:
        return jsonify({'gesture': 'Halt', 'error': str(e)})

if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5000)
