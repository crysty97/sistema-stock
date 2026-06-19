def test_create_product(client, auth_headers):
    response = client.post("/products/", json={
        "sku": "TEST-001",
        "name": "Producto Test",
        "price": 19.99,
        "min_stock": 5,
        "current_stock": 50,
    }, headers=auth_headers)
    assert response.status_code == 200
    data = response.json()
    assert data["sku"] == "TEST-001"
    assert data["name"] == "Producto Test"
    assert data["price"] == 19.99
    assert data["id"] is not None


def test_list_products(client, auth_headers):
    client.post("/products/", json={
        "sku": "LIST-001",
        "name": "Producto Lista",
        "price": 10.00,
    }, headers=auth_headers)
    client.post("/products/", json={
        "sku": "LIST-002",
        "name": "Producto Lista 2",
        "price": 20.00,
    }, headers=auth_headers)
    response = client.get("/products/", headers=auth_headers)
    assert response.status_code == 200
    data = response.json()
    assert data["total"] >= 2
    assert len(data["items"]) >= 2


def test_update_product(client, auth_headers):
    create = client.post("/products/", json={
        "sku": "UPD-001",
        "name": "Producto Update",
        "price": 10.00,
    }, headers=auth_headers)
    product_id = create.json()["id"]
    response = client.patch(f"/products/{product_id}", json={
        "name": "Producto Actualizado",
        "price": 25.00,
    }, headers=auth_headers)
    assert response.status_code == 200
    assert response.json()["name"] == "Producto Actualizado"
    assert response.json()["price"] == 25.00


def test_delete_product(client, auth_headers):
    create = client.post("/products/", json={
        "sku": "DEL-001",
        "name": "Producto Delete",
        "price": 10.00,
    }, headers=auth_headers)
    product_id = create.json()["id"]
    response = client.delete(f"/products/{product_id}", headers=auth_headers)
    assert response.status_code == 200
    get_resp = client.get(f"/products/{product_id}", headers=auth_headers)
    assert get_resp.status_code == 404


def test_duplicate_sku_error(client, auth_headers):
    client.post("/products/", json={
        "sku": "DUP-001",
        "name": "Producto Dup",
        "price": 10.00,
    }, headers=auth_headers)
    response = client.post("/products/", json={
        "sku": "DUP-001",
        "name": "Producto Dup 2",
        "price": 20.00,
    }, headers=auth_headers)
    assert response.status_code == 400


def test_qr_generation(client, auth_headers):
    create = client.post("/products/", json={
        "sku": "QR-001",
        "name": "Producto QR",
        "price": 9.99,
    }, headers=auth_headers)
    product_id = create.json()["id"]
    response = client.get(f"/products/{product_id}/qr", headers=auth_headers)
    assert response.status_code == 200
    assert response.headers["content-type"] == "image/png"
