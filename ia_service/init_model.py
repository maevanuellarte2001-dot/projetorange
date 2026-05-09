import tensorflow as tf
from tensorflow.keras.applications import MobileNetV2
from tensorflow.keras.layers import Dense, GlobalAveragePooling2D
from tensorflow.keras.models import Model
import os

# Création d'un modèle léger (MobileNetV2)
base_model = MobileNetV2(weights='imagenet', include_top=False, input_shape=(224, 224, 3))
x = base_model.output
x = GlobalAveragePooling2D()(x)
x = Dense(3, activation='softmax')(x) # 3 niveaux d'usure
model = Model(inputs=base_model.input, outputs=x)

model.save('ia_service/tire_model.h5')
print("Le cerveau de l'IA a été créé avec succès !")