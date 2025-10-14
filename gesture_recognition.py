# import mediapipe as mp
# from collections import deque

# mp_hands = mp.solutions.hands
# mp_drawing = mp.solutions.drawing_utils

# prev_positions = deque(maxlen=5)

# def recognize_gesture(frame):
#     gesture_label = "Halt"
#     with mp_hands.Hands(
#         static_image_mode=False,
#         max_num_hands=1,
#         min_detection_confidence=0.6,
#         min_tracking_confidence=0.6
#     ) as hands:
#         import cv2
#         image_rgb = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
#         result = hands.process(image_rgb)

#         if not result.multi_hand_landmarks:
#             return gesture_label

#         landmarks = result.multi_hand_landmarks[0]
#         mp_drawing.draw_landmarks(frame, landmarks, mp_hands.HAND_CONNECTIONS)

#         wrist = landmarks.landmark[0]
#         index_tip = landmarks.landmark[8]
#         thumb_tip = landmarks.landmark[4]

#         prev_positions.append((wrist.x, wrist.y))

#         # STATIC GESTURES
#         if index_tip.y < wrist.y and thumb_tip.y < wrist.y:
#             gesture_label = "Zoom-In"
#         elif index_tip.y > wrist.y and thumb_tip.y > wrist.y:
#             gesture_label = "Zoom-Out"
#         elif index_tip.x < wrist.x - 0.05:
#             gesture_label = "Rotate-Left"
#         elif index_tip.x > wrist.x + 0.05:
#             gesture_label = "Rotate-Right"

#         # DYNAMIC GESTURES
#         if len(prev_positions) >= 2:
#             dx = prev_positions[-1][0] - prev_positions[0][0]
#             dy = prev_positions[-1][1] - prev_positions[0][1]

#             if dx > 0.05:
#                 gesture_label = "Turn-Right-30"
#             elif dx < -0.05:
#                 gesture_label = "Turn-Left-30"
#             elif dy < -0.05:
#                 gesture_label = "Up"
#             elif dy > 0.05:
#                 gesture_label = "Down"

#     return gesture_label


# import mediapipe as mp
# from collections import deque
# import math # Used for distance calculations

# mp_hands = mp.solutions.hands
# mp_drawing = mp.solutions.drawing_utils

# # Increased maxlen for better detection of swipes (Corner gestures)
# prev_positions = deque(maxlen=10) 
# # Global state to track the previous distance for dynamic zoom (Flower)
# last_thumb_pinky_distance = 0 

# def recognize_gesture(frame):
#     # This must be reset every frame
#     gesture_label = "Halt" 
    
#     with mp_hands.Hands(
#         static_image_mode=False,
#         max_num_hands=1,
#         min_detection_confidence=0.6,
#         min_tracking_confidence=0.6
#     ) as hands:
#         import cv2
#         # Mediapipie processes RGB
#         image_rgb = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
#         result = hands.process(image_rgb)

#         if not result.multi_hand_landmarks:
#             # If no hand is detected, keep the last known state or Halt
#             return gesture_label

#         landmarks = result.multi_hand_landmarks[0]
#         # mp_drawing.draw_landmarks(frame, landmarks, mp_hands.HAND_CONNECTIONS) # Keep this commented unless debugging

#         # --- Landmark Definitions ---
#         wrist = landmarks.landmark[0]
#         index_tip = landmarks.landmark[8]
#         thumb_tip = landmarks.landmark[4]
#         little_tip = landmarks.landmark[20] # For flower gesture

#         # --- 1. DYNAMIC ZOOM (Flower Gesture) ---
#         global last_thumb_pinky_distance
        
#         # Calculate distance between thumb and little finger (proxy for flower size)
#         current_distance_tp = math.hypot(thumb_tip.x - little_tip.x, thumb_tip.y - little_tip.y)
        
#         # Threshold for rapid change in distance
#         DELTA_DISTANCE_ZOOM = 0.04 

#         if last_thumb_pinky_distance != 0:
#             # Zoom-In: Rapidly opening the flower (increase in distance)
#             if current_distance_tp - last_thumb_pinky_distance > DELTA_DISTANCE_ZOOM:
#                 gesture_label = "Zoom-In" 
#             # Zoom-Out: Rapidly closing the flower (decrease in distance)
#             elif last_thumb_pinky_distance - current_distance_tp > DELTA_DISTANCE_ZOOM:
#                 gesture_label = "Zoom-Out"

#         # Update global state for next frame's comparison
#         last_thumb_pinky_distance = current_distance_tp

#         # --- 2. STATIC GESTURES (Only check if not zooming) ---
#         if gesture_label == "Halt":
#             # Translate Up: Thumb and Index above the Wrist (Replaces old Zoom-In)
#             if index_tip.y < wrist.y and thumb_tip.y < wrist.y:
#                 gesture_label = "Up"
#             # Translate Down: Thumb and Index below the Wrist (Replaces old Zoom-Out)
#             elif index_tip.y > wrist.y and thumb_tip.y > wrist.y:
#                 gesture_label = "Down"
            
#             # Rotate Left/Right (Kept the same logic)
#             elif index_tip.x < wrist.x - 0.05:
#                 gesture_label = "Rotate-Left"
#             elif index_tip.x > wrist.x + 0.05:
#                 gesture_label = "Rotate-Right"

#         # --- 3. DYNAMIC CORNER SWIPES ---
#         prev_positions.append((wrist.x, wrist.y))
#         SWIPE_THRESHOLD = 0.08
        
#         # Only check after enough frames and if no other gesture is currently active
#         if len(prev_positions) == prev_positions.maxlen and gesture_label == "Halt":
#             dx = prev_positions[-1][0] - prev_positions[0][0] # Change in X (right is positive)
#             dy = prev_positions[-1][1] - prev_positions[0][1] # Change in Y (down is positive)

#             # Corner Right: Swipe Down (+Y) and Right (+X)
#             if dx > SWIPE_THRESHOLD and dy > SWIPE_THRESHOLD:
#                 gesture_label = "Corner-Right"
#                 prev_positions.clear() # Clear history after trigger
            
#             # Corner Left: Swipe Down (+Y) and Left (-X)
#             elif dx < -SWIPE_THRESHOLD and dy > SWIPE_THRESHOLD:
#                 gesture_label = "Corner-Left"
#                 prev_positions.clear() # Clear history after trigger
            
#     return gesture_label

import mediapipe as mp
from collections import deque
import math
import cv2

mp_hands = mp.solutions.hands
mp_drawing = mp.solutions.drawing_utils

# Increased maxlen to 15 for smoother dynamic tracking
prev_positions = deque(maxlen=15)
# New deque to track thumb-index distance history
pinch_history = deque(maxlen=5) 

# Sensitivity threshold for dynamic gestures
SWIPE_THRESHOLD = 0.08
ZOOM_TOTAL_CHANGE_THRESHOLD = 0.08 
# Number of frames to check back for dynamic change
ZOOM_FRAMES_BACK = 4 

def recognize_gesture(frame):
    gesture_label = "Halt"

    with mp_hands.Hands(
        static_image_mode=False,
        max_num_hands=1,
        min_detection_confidence=0.6,
        min_tracking_confidence=0.6
    ) as hands:
        image_rgb = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
        result = hands.process(image_rgb)

        if not result.multi_hand_landmarks:
            # If hand disappears, Halt
            return "Halt" 

        landmarks = result.multi_hand_landmarks[0]

        # ---- Key Landmarks ----
        wrist = landmarks.landmark[0]
        thumb_tip = landmarks.landmark[4]
        index_tip = landmarks.landmark[8]
        middle_tip = landmarks.landmark[12]
        ring_tip = landmarks.landmark[16]
        pinky_tip = landmarks.landmark[20]

        # ===============================================================
        # 1️⃣ ZOOM (Stable Dynamic Pinch Detection)
        # ===============================================================
        # Calculate current thumb-index distance
        current_distance_ti = math.hypot(thumb_tip.x - index_tip.x, thumb_tip.y - index_tip.y)
        pinch_history.append(current_distance_ti)
        
        # Only check after enough frames have been collected
        if len(pinch_history) == pinch_history.maxlen:
            distance_start = pinch_history[0]
            distance_end = pinch_history[-1]
            
            # Check for total change over the 5-frame window
            total_change = distance_end - distance_start
            
            if total_change > ZOOM_TOTAL_CHANGE_THRESHOLD:
                gesture_label = "Zoom-In" # Opening the pinch = Zoom In
            elif total_change < -ZOOM_TOTAL_CHANGE_THRESHOLD:
                gesture_label = "Zoom-Out" # Closing the pinch = Zoom Out

        # ===============================================================
        # 2️⃣ STATIC GESTURES (Only if not Zooming)
        # ===============================================================
        if gesture_label == "Halt":
            # Collect all fingertip y-positions
            fingertips_y = [thumb_tip.y, index_tip.y, middle_tip.y, ring_tip.y, pinky_tip.y]

            # UP → All fingers above the wrist
            if all(fy < wrist.y - 0.02 for fy in fingertips_y):
                gesture_label = "Up"

            # DOWN → All fingers below the wrist
            elif all(fy > wrist.y + 0.02 for fy in fingertips_y):
                gesture_label = "Down"

            # ROTATE LEFT / RIGHT 
            elif index_tip.x < wrist.x - 0.05:
                gesture_label = "Rotate-Left"
            elif index_tip.x > wrist.x + 0.05:
                gesture_label = "Rotate-Right"

            # HALT (Fist) detection — all fingers close to wrist (Ensures Halt overrides rotation/Up/Down if fingers are closed)
            elif all(abs(fy - wrist.y) < 0.03 for fy in fingertips_y):
                gesture_label = "Halt"


        # ===============================================================
        # 3️⃣ DYNAMIC CORNER SWIPES (Only if no other gesture is active)
        # ===============================================================
        wrist_xy = (wrist.x, wrist.y)
        prev_positions.append(wrist_xy)

        if len(prev_positions) == prev_positions.maxlen and gesture_label == "Halt":
            dx = prev_positions[-1][0] - prev_positions[0][0] # Change in X
            dy = prev_positions[-1][1] - prev_positions[0][1] # Change in Y

            if dx > SWIPE_THRESHOLD and dy > SWIPE_THRESHOLD:
                gesture_label = "Corner-Right"
                prev_positions.clear()
            elif dx < -SWIPE_THRESHOLD and dy > SWIPE_THRESHOLD:
                gesture_label = "Corner-Left"
                prev_positions.clear()

    return gesture_label