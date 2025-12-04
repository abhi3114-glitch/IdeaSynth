import requests
import json

def verify_ideas():
    # 1. Get clusters for job 7 (from user screenshot)
    job_id = 7
    print(f"Fetching clusters for job {job_id}...")
    try:
        response = requests.get(f"http://localhost:8000/api/clusters/{job_id}")
        if response.status_code != 200:
            print(f"Failed to fetch clusters: {response.text}")
            return

        clusters = response.json()
        if not clusters:
            print("No clusters found.")
            return

        # 2. Trigger idea generation for the first cluster
        cluster_id = clusters[0]['id']
        print(f"Triggering idea generation for cluster {cluster_id}...")
        
        gen_response = requests.post(f"http://localhost:8000/api/clusters/{job_id}/{cluster_id}/generate")
        
        if gen_response.status_code != 200:
            print(f"Failed to generate ideas: {gen_response.text}")
            return

        ideas = gen_response.json()
        print(f"Generated {len(ideas)} ideas.")
        
        # 3. Check if they are demo ideas
        is_demo = any("Demo Idea" in idea.get("title", "") for idea in ideas)
        
        if is_demo:
            print("FAILURE: Still returning Demo Ideas.")
        else:
            print("SUCCESS: Real ideas generated!")
            print("First idea title:", ideas[0].get("title"))

    except Exception as e:
        print(f"Error: {e}")

if __name__ == "__main__":
    verify_ideas()
