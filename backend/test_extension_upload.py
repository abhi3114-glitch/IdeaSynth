import requests
import json
import time

def test_upload_history():
    url = "http://localhost:8000/api/upload-history"
    
    # Mock data mimicking the extension's payload
    mock_history = {
        "Browser History": [
            {
                "url": "https://www.google.com",
                "title": "Google",
                "visit_count": 5,
                "time_usec": int(time.time() * 1000000)
            },
            {
                "url": "https://github.com",
                "title": "GitHub",
                "visit_count": 10,
                "time_usec": int(time.time() * 1000000) - 3600000000 # 1 hour ago
            }
        ]
    }
    
    # Create the file payload
    files = {
        'file': ('chrome_history_export.json', json.dumps(mock_history), 'application/json')
    }
    
    try:
        print(f"Sending request to {url}...")
        response = requests.post(url, files=files)
        
        print(f"Status Code: {response.status_code}")
        print(f"Response Body: {response.text}")
        
        if response.status_code == 200:
            print("SUCCESS: History uploaded successfully.")
            return True
        else:
            print("FAILURE: Upload failed.")
            return False
            
    except requests.exceptions.ConnectionError:
        print("ERROR: Could not connect to backend. Is it running on localhost:8000?")
        return False
    except Exception as e:
        print(f"ERROR: An unexpected error occurred: {e}")
        return False

if __name__ == "__main__":
    test_upload_history()
