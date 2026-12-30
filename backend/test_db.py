from database import get_connection

try:
    connection = get_connection()

    if connection.is_connected():
        print("MySQL Connected Successfully!")

    connection.close()

except Exception as error:
    print("Connection failed:", error)
