from fastapi.middleware.cors import CORSMiddleware
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field
from typing import Literal
from decimal import Decimal
from database import get_connection
import mysql.connector

app = FastAPI(title="Finance Dashboard API")
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://localhost:5174"
    ],
    allow_credentials=False,
    allow_methods=["GET", "POST", "PUT", "DELETE"],
    allow_headers=["Content-Type"],
)


class Transaction(BaseModel):
    name: str = Field(min_length=1, max_length=100)
    amount: Decimal = Field(gt=0, max_digits=12, decimal_places=2)
    type: Literal["Income", "Expense"]


@app.get("/")
def home():
    return {"message": "Finance Dashboard API Working"}


@app.get("/transactions")
def get_transactions():
    connection = None
    cursor = None

    try:
        connection = get_connection()
        cursor = connection.cursor(dictionary=True)

        cursor.execute(
            "SELECT id, name, amount, type, created_at "
            "FROM transactions ORDER BY id DESC"
        )

        return cursor.fetchall()

    except mysql.connector.Error:
        raise HTTPException(
            status_code=500,
            detail="Database error while fetching transactions"
        )

    finally:
        if cursor:
            cursor.close()
        if connection:
            connection.close()


@app.post("/transactions", status_code=201)
def add_transaction(transaction: Transaction):
    connection = None
    cursor = None

    try:
        connection = get_connection()
        cursor = connection.cursor()

        cursor.execute(
            """
            INSERT INTO transactions (name, amount, type)
            VALUES (%s, %s, %s)
            """,
            (
                transaction.name,
                str(transaction.amount),
                transaction.type
            )
        )

        connection.commit()

        return {
            "id": cursor.lastrowid,
            **transaction.model_dump(mode="json")
        }

    except mysql.connector.Error:
        if connection:
            connection.rollback()

        raise HTTPException(
            status_code=500,
            detail="Database error while adding transaction"
        )

    finally:
        if cursor:
            cursor.close()
        if connection:
            connection.close()


@app.delete("/transactions/{transaction_id}")
def delete_transaction(transaction_id: int):
    connection = None
    cursor = None

    try:
        connection = get_connection()
        cursor = connection.cursor()

        cursor.execute(
            "DELETE FROM transactions WHERE id = %s",
            (transaction_id,)
        )

        if cursor.rowcount == 0:
            raise HTTPException(
                status_code=404,
                detail="Transaction not found"
            )

        connection.commit()

        return {"message": "Transaction deleted"}

    except mysql.connector.Error:
        if connection:
            connection.rollback()

        raise HTTPException(
            status_code=500,
            detail="Database error while deleting transaction"
        )

    finally:
        if cursor:
            cursor.close()
        if connection:
            connection.close()


@app.get("/summary")
def get_summary():
    connection = None
    cursor = None

    try:
        connection = get_connection()
        cursor = connection.cursor(dictionary=True)

        cursor.execute("""
            SELECT
                COALESCE(
                    SUM(CASE WHEN type = 'Income'
                        THEN amount ELSE 0 END), 0
                ) AS income,
                COALESCE(
                    SUM(CASE WHEN type = 'Expense'
                        THEN amount ELSE 0 END), 0
                ) AS expenses
            FROM transactions
        """)

        result = cursor.fetchone()

        income = result["income"]
        expenses = result["expenses"]

        return {
            "income": income,
            "expenses": expenses,
            "balance": income - expenses
        }

    except mysql.connector.Error:
        raise HTTPException(
            status_code=500,
            detail="Database error while calculating summary"
        )

    finally:
        if cursor:
            cursor.close()
        if connection:
            connection.close()


@app.put("/transactions/{transaction_id}")
def update_transaction(
    transaction_id: int,
    transaction: Transaction
):
    connection = None
    cursor = None

    try:
        connection = get_connection()
        cursor = connection.cursor()

        query = """
            UPDATE transactions
            SET name = %s,
                amount = %s,
                type = %s
            WHERE id = %s
        """

        cursor.execute(
            query,
            (
                transaction.name,
                str(transaction.amount),
                transaction.type,
                transaction_id
            )
        )

        if cursor.rowcount == 0:
            cursor.execute(
                "SELECT id FROM transactions WHERE id = %s",
                (transaction_id,)
            )

            if cursor.fetchone() is None:
                raise HTTPException(
                    status_code=404,
                    detail="Transaction not found"
                )

        connection.commit()

        return {
            "message": "Transaction updated successfully"
        }

    except mysql.connector.Error:
        if connection:
            connection.rollback()

        raise HTTPException(
            status_code=500,
            detail="Database error while updating transaction"
        )

    finally:
        if cursor:
            cursor.close()
        if connection:
            connection.close()
