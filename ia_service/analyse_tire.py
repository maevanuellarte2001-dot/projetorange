import sys
import json
import os
import tensorflow as tf
import numpy as np
from PIL import Image

# Désactiver les logs inutiles de TensorFlow
os.environ['TF_CPP_MIN_LOG_LEVEL'] = '3'

def run_analysis(img_path):
    try:
        model = tf.keras.models.load_model('ia_service/tire_model.h5')
        
        # Préparation de l'image
        img = Image.open(img_path).convert('RGB').resize((224, 224))
        img_array = np.array(img) / 255.0
        img_array = np.expand_dims(img_array, axis=0)

        # Prédiction
        preds = model.predict(img_array, verbose=0)
        classe = np.argmax(preds[0])
        confiance = float(np.max(preds[0])) * 100

        res = {
            "success": True,
            "label": ["Usé (Rejet)", "Moyen (Recyclable)", "Neuf (Réemploi)"][classe],
            "score": f"{confiance:.2f}%",
            "color": ["#e74c3c", "#f39c12", "#1abc9c"][classe]
        }
        return res
    except Exception as e:
        return {"success": False, "message": str(e)}

if __name__ == "__main__":
    image_path = sys.argv[1]
    print(json.dumps(run_analysis(image_path)))