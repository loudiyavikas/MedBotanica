import torch
from PIL import Image
from transformers import BlipProcessor, BlipForConditionalGeneration
import os

# --- Configuration for Local Loading ---
# IMPORTANT: Replace this path with the local directory where you have 
# saved the processor and model files (e.g., from Kaggle or a previous download).
# This folder must contain files like config.json, pytorch_model.bin, and 
# processor configuration files.
LOCAL_MODEL_PATH = "./fine_tuned_blip_herbal_plants_fixed3/"

# Replace this with the path to the image you want to caption.
IMAGE_PATH = "./ashwagandha.jpg"

def generate_image_caption(image_path: str):
    """
    Loads an image and uses the BLIP model to generate a descriptive caption.
    The model is loaded from a local directory specified by LOCAL_MODEL_PATH.

    Args:
        image_path (str): The file path of the image to process.
    """
    print(f"Attempting to load model from local path: {LOCAL_MODEL_PATH}...")
    
    # Check if the local directory exists before attempting to load
    if not os.path.isdir(LOCAL_MODEL_PATH):
        print(f"Error: Local model directory not found at: {LOCAL_MODEL_PATH}")
        print("Please ensure you have downloaded the BLIP model files and updated 'LOCAL_MODEL_PATH' to the correct folder.")
        return

    try:
        # Load the processor and the model directly from the local folder
        processor = BlipProcessor.from_pretrained(LOCAL_MODEL_PATH)
        model = BlipForConditionalGeneration.from_pretrained(LOCAL_MODEL_PATH)
        print("Successfully loaded model and processor from local files.")
    except Exception as e:
        print(f"Error loading model or processor from local path.")
        print(f"Error details: {e}")
        print("Check if all necessary files (config.json, pytorch_model.bin, etc.) are present in the specified directory.")
        return

    # 1. Load the Image
    if not os.path.exists(image_path):
        print(f"Error: Image file not found at path: {image_path}")
        print("Please replace 'test_image.jpg' with a valid path to your image.")
        return

    try:
        # Open the image using Pillow
        raw_image = Image.open(image_path).convert('RGB')
        print(f"Successfully loaded image from: {image_path}")
    except Exception as e:
        print(f"Error opening image file: {e}")
        return

    print("Generating caption...")

    # 2. Pre-process the Image
    # 'processor' handles resizing, normalization, and converting to a tensor.
    # Note: No need for device handling (CPU/GPU) for simple inference here, 
    # but for production, you might move the model to CUDA/MPS if available.
    inputs = processor(raw_image, return_tensors="pt")

    # 3. Generate the Caption
    # The 'generate' function runs the image through the model to create the caption.
    out = model.generate(**inputs, max_length=50)

    # 4. Decode and Print the Result
    # The result is a token ID tensor, so we decode it back into a human-readable string.
    caption = processor.decode(out[0], skip_special_tokens=True)

    print("\n--- Result ---")
    print(f"Generated Caption: {caption}")
    print("--------------\n")

if __name__ == "__main__":
    # To run this script, you must have the following libraries installed:
    # pip install transformers pillow torch
    
    # Ensure the model files are present in the 'blip_local_model/' directory 
    # and the IMAGE_PATH is correct before running.
    generate_image_caption(IMAGE_PATH)
