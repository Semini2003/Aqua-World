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

## Key Project Highlights

- **Full-Stack Architecture:** Separate React frontend and Spring Boot backend for better organization and maintainability.
- **Centralized Management:** A dedicated admin dashboard for managing products, customers, orders, inventory, and delivery settings.
- **Inventory Management:** Automatic stock restoration when an order is cancelled.
- **Order Lifecycle Management:** Structured order processing from placement to delivery.
- **Business Reporting:** Daily sales reports with PDF and CSV export capabilities.
- **Secure Admin Access:** Token-based authentication for administrative API operations.

## System Architecture

The application follows a client-server architecture:

- **Frontend:** React with Vite provides the user interface.
- **Backend:** Spring Boot handles business logic and REST API operations.
- **Database:** Microsoft SQL Server stores application data.
- **Communication:** The frontend communicates with the backend through REST APIs.

## Future Enhancements

Potential improvements for future development:

- Online payment gateway integration.
- Email notifications for order updates.
- Advanced sales analytics and visual dashboards.
- Customer order tracking.
- Enhanced authentication and authorization.

## Learning Outcomes

This project provides practical experience in:

- Full-stack web application development.
- REST API design and integration.
- Relational database design and management.
- Frontend and backend integration.
- Git and GitHub version control.
- E-commerce business workflow management.

---

Project: AquaWorld  
Category: Full-Stack E-Commerce Web Application  
Status: Under Development


## Customer Shopping Features

- **Product Browsing:** Explore ornamental fish with product images, descriptions, and prices.
- **Shopping Cart:** Add fish to the cart and manage selected items before checkout.
- **Order Placement:** Submit orders through the website.
- **Customer Accounts:** Register and log in to access customer features.
- **Order Management:** View and manage placed orders through the customer account.
