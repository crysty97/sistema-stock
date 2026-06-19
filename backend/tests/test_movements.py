def _create_product(client, auth_headers, sku="MOV-001", stock=100):
    res = client.post("/products/", json={
        "sku": sku,
        "name": f"Producto {sku}",
        "price": 10.00,
        "current_stock": stock,
    }, headers=auth_headers)
    return res.json()["id"]


def _create_warehouse(client, auth_headers):
    res = client.post("/warehouses/", json={
        "name": "Almacén Test",
        "address": "Calle 1",
    }, headers=auth_headers)
    return res.json()["id"]


def test_create_entrada(client, auth_headers):
    product_id = _create_product(client, auth_headers, "ENT-001", 50)
    warehouse_id = _create_warehouse(client, auth_headers)
    response = client.post("/movements/", json={
        "product_id": product_id,
        "type": "entrada",
        "quantity": 20,
        "warehouse_id": warehouse_id,
    }, headers=auth_headers)
    assert response.status_code == 200
    data = response.json()
    assert data["type"] == "entrada"
    assert data["quantity"] == 20
    product = client.get(f"/products/{product_id}", headers=auth_headers).json()
    assert product["current_stock"] == 70


def test_create_salida(client, auth_headers):
    product_id = _create_product(client, auth_headers, "SAL-001", 50)
    response = client.post("/movements/", json={
        "product_id": product_id,
        "type": "salida",
        "quantity": 15,
    }, headers=auth_headers)
    assert response.status_code == 200
    data = response.json()
    assert data["type"] == "salida"
    assert data["quantity"] == 15
    product = client.get(f"/products/{product_id}", headers=auth_headers).json()
    assert product["current_stock"] == 35


def test_insufficient_stock_error(client, auth_headers):
    product_id = _create_product(client, auth_headers, "INS-001", 5)
    warehouse_id = _create_warehouse(client, auth_headers)
    response = client.post("/movements/", json={
        "product_id": product_id,
        "type": "salida",
        "quantity": 20,
        "warehouse_id": warehouse_id,
    }, headers=auth_headers)
    assert response.status_code == 400
    assert "insuficiente" in response.json()["detail"].lower()


def test_list_movements(client, auth_headers):
    product_id = _create_product(client, auth_headers, "LST-001", 100)
    warehouse_id = _create_warehouse(client, auth_headers)
    client.post("/movements/", json={
        "product_id": product_id,
        "type": "entrada",
        "quantity": 10,
        "warehouse_id": warehouse_id,
    }, headers=auth_headers)
    client.post("/movements/", json={
        "product_id": product_id,
        "type": "salida",
        "quantity": 5,
        "warehouse_id": warehouse_id,
    }, headers=auth_headers)
    response = client.get("/movements/", headers=auth_headers)
    assert response.status_code == 200
    data = response.json()
    assert data["total"] >= 2
