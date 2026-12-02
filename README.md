# AquaWorld

Spring Boot backend + React (Vite) frontend + SQL Server.

## Run

1. SSMS: run the files in `sql-files/` if the database is new, then `sql/admin_setup.sql`
   (put the email of an account you registered on the website in the UPDATE line, so it becomes ADMIN).
2. Backend: open `backend/` in IntelliJ and run `BackendApplication` (port 8080).
3. Frontend: `cd frontend`, `npm install`, `npm run dev` (http://localhost:5173).
4. Log in with the admin account. You land on the admin dashboard.
   Admins also get an "Admin Dashboard" button in the shop navbar.

## Admin dashboard tabs

- Overview: orders, revenue, customers, low stock.
- Orders: open an order, change order status (Pending > Confirmed > Packed > Shipped > Delivered / Cancelled)
  and payment status. Cancelling puts the fish back in stock.
- Fish & Stock: add / edit fish, change stock, show or hide on the shop.
- Customers: search, View (details, addresses, orders), Edit (name, email, phone), Delete.
  A customer who has orders can't be deleted (orders are kept for sales records).
- Delivery: delivery fee per province.
- Daily Report: pick any date, see orders, sales, fish sold, payments, provinces.
  Buttons: Print / Save as PDF, Download CSV.

Admin login gives a token kept in server memory (8 hours, cleared when the backend restarts).
Everything under /api/admin needs it.
