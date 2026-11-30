#!/usr/bin/env python3
import requests
import json
import time

BASE_URL = "http://localhost:8080/api"

# 1. S'inscrire
print("1. Inscription...")
register_data = {
    "email": "test-delete3@example.com",
    "password": "password123",
    "firstName": "Test",
    "lastName": "Delete"
}
response = requests.post(f"{BASE_URL}/auth/register", json=register_data)
print(f"   Status: {response.status_code}")
if response.status_code == 200:
    token = response.json()["token"]
    print(f"   Token: {token[:30]}...")
else:
    print(f"   Error: {response.text}")
    exit(1)

# 2. Acheter un pack
print("\n2. Acheter le pack skill-revue-code...")
order_data = {"packSlugs": ["skill-revue-code"]}
headers = {"Authorization": f"Bearer {token}"}
response = requests.post(f"{BASE_URL}/orders", json=order_data, headers=headers)
print(f"   Status: {response.status_code}")
if response.status_code == 200:
    order = response.json()
    order_id = order["id"]
    print(f"   Order ID: {order_id}")
else:
    print(f"   Error: {response.text}")
    exit(1)

# 3. Payer la commande
print("\n3. Payer la commande...")
response = requests.post(f"{BASE_URL}/orders/{order_id}/pay", headers=headers)
print(f"   Status: {response.status_code}")
print(f"   Response: {response.json()}")

# 4. Créer un avis
print("\n4. Créer un avis...")
review_data = {"rating": 4, "comment": "Test avis à supprimer"}
response = requests.post(f"{BASE_URL}/packs/skill-revue-code/reviews", json=review_data, headers=headers)
print(f"   Status: {response.status_code}")
if response.status_code == 200:
    review = response.json()
    review_id = review["id"]
    print(f"   Review ID: {review_id}")
    print(f"   Review: {review}")
else:
    print(f"   Error: {response.text}")
    exit(1)

# 5. Lister les avis avant suppression
print("\n5. Lister les avis avant suppression...")
response = requests.get(f"{BASE_URL}/packs/skill-revue-code/reviews", headers=headers)
print(f"   Status: {response.status_code}")
reviews_before = response.json()
print(f"   Nombre d'avis: {len(reviews_before)}")
for r in reviews_before:
    print(f"   - ID: {r['id']}, Comment: {r.get('comment', 'N/A')}")

# 6. Supprimer l'avis
print(f"\n6. Supprimer l'avis {review_id}...")
response = requests.delete(f"{BASE_URL}/packs/skill-revue-code/reviews/{review_id}", headers=headers)
print(f"   Status: {response.status_code}")
if response.status_code == 200:
    print("   ✓ Suppression réussie")
else:
    print(f"   ✗ Error: {response.text}")

# 7. Lister les avis après suppression
print("\n7. Lister les avis après suppression...")
response = requests.get(f"{BASE_URL}/packs/skill-revue-code/reviews", headers=headers)
print(f"   Status: {response.status_code}")
reviews_after = response.json()
print(f"   Nombre d'avis: {len(reviews_after)}")
for r in reviews_after:
    print(f"   - ID: {r['id']}, Comment: {r.get('comment', 'N/A')}")

print("\n✅ Test terminé avec succès !")
