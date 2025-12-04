from PIL import Image
import os

def resize_icons():
    try:
        # Open the source image
        source_path = "app_icon.png"
        if not os.path.exists(source_path):
            print(f"Error: {source_path} not found.")
            return

        img = Image.open(source_path)
        
        # Sizes required by Chrome
        sizes = [16, 48, 128]
        
        for size in sizes:
            # Resize using LANCZOS for high quality downsampling
            resized_img = img.resize((size, size), Image.Resampling.LANCZOS)
            output_filename = f"icon{size}.png"
            resized_img.save(output_filename)
            print(f"Created {output_filename}")

    except Exception as e:
        print(f"An error occurred: {e}")

if __name__ == "__main__":
    resize_icons()
