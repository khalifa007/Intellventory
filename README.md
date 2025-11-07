# Intellventory - AI-Powered Inventory Management

**Intellventory** is a modern, web-based intelligent inventory management system designed for SMEs with AI-based recommendations for stock management, reallocation, and demand prediction.

## Features

### Core Functionality
- **Warehouse Management**: Register and manage multiple warehouse locations with geographic coordinates
- **Item Catalog**: Comprehensive inventory item management with SKU tracking, categories, and pricing
- **QR Code Integration**: Generate QR codes for items and scan them for quick stock movements
- **Stock Movement Tracking**: Log stock in/out transactions with detailed reasons and timestamps
- **Geographic Dashboard**: Interactive map showing all warehouse locations with real-time inventory data
- **AI-Powered Insights**: Smart recommendations for restocking, reallocation, and demand prediction

### Key Features
1. **Real-time Dashboard**
   - Live inventory statistics across all warehouses
   - Interactive map with warehouse markers (Leaflet.js)
   - Recent movement history
   - AI insights summary

2. **Warehouse Management**
   - Add/edit/delete warehouses
   - Set capacity and location coordinates
   - View stock levels and utilization rates
   - Visual capacity indicators

3. **Inventory Items**
   - Full CRUD operations for items
   - Category management
   - Stock level tracking per warehouse
   - Minimum stock level alerts
   - QR code generation for each item

4. **Stock Movements**
   - Log stock in/out transactions
   - QR code scanning for quick item selection
   - Movement history with search
   - Automatic stock level updates

5. **AI Recommendations Engine**
   - **Restock Alerts**: Identifies items below minimum stock levels
   - **Reallocation Suggestions**: Recommends transfers from surplus to shortage locations
   - **Demand Predictions**: Analyzes movement patterns to predict high-demand items
   - **Slow-Moving Inventory**: Identifies items with low turnover
   - Priority-based recommendations (Critical, High, Medium, Low)
   - Visual analytics with charts

## Tech Stack

### Frontend
- **React 18**: Modern UI library
- **Vite**: Fast build tool and dev server
- **React Router**: Client-side routing
- **TailwindCSS**: Utility-first CSS framework
- **Lucide React**: Beautiful icon library

### Maps & Visualization
- **Leaflet.js**: Interactive maps for warehouse locations
- **React-Leaflet**: React bindings for Leaflet
- **Chart.js**: Data visualization
- **React-ChartJS-2**: React wrapper for Chart.js

### QR Code
- **react-qr-code**: QR code generation
- **html5-qrcode**: QR code scanning using device camera

### Data Storage
- **LocalStorage**: Browser-based storage for demo purposes
- Pre-populated with sample data for Oman warehouses

## Installation & Setup

### Prerequisites
- Node.js 16+ installed
- npm or yarn package manager

### Steps

1. **Navigate to project directory**
   ```bash
   cd marwa-storage
   ```

2. **Install dependencies** (already done)
   ```bash
   npm install
   ```

3. **Start development server**
   ```bash
   npm run dev
   ```

4. **Open in browser**
   - The app will automatically open at `http://localhost:3000`
   - Or manually visit: `http://localhost:3000`

### Build for Production

```bash
npm run build
```

The optimized production build will be in the `dist/` folder.

### Preview Production Build

```bash
npm run preview
```

## Usage Guide

### Getting Started

1. **Dashboard**: View overall inventory statistics and warehouse locations on the map
2. **Warehouses**: Manage your warehouse locations (sample data for Oman included)
3. **Items**: Browse inventory items, view stock levels, and generate QR codes
4. **Movements**: Log stock in/out transactions using QR scanning or manual entry
5. **AI Insights**: Review AI-generated recommendations for optimal inventory management

### Sample Data

The app comes pre-loaded with:
- **4 Warehouses** in Oman (Muscat, Salalah, Sohar, Nizwa)
- **10 Inventory Items** across categories (Electronics, Furniture, Stationery)
- **50 Stock Movements** over the past 30 days
- **Real-time AI Recommendations** based on patterns

### QR Code Workflow

1. Go to **Items** page
2. Click the QR icon next to any item to view its QR code
3. In **Movements** page, click "Scan QR" to activate camera
4. Scan the QR code to auto-select the item
5. Complete the movement form

## Project Structure

```
marwa-storage/
├── src/
│   ├── components/        # Reusable UI components
│   │   └── Navbar.jsx    # Navigation bar
│   ├── pages/            # Main application pages
│   │   ├── Dashboard.jsx         # Main dashboard with map
│   │   ├── Warehouses.jsx        # Warehouse management
│   │   ├── Items.jsx             # Item catalog
│   │   ├── StockMovements.jsx    # Movement logging
│   │   └── AIRecommendations.jsx # AI insights
│   ├── services/         # Business logic
│   │   └── aiService.js  # AI recommendation engine
│   ├── utils/            # Utility functions
│   │   ├── storage.js    # LocalStorage helpers
│   │   └── mockData.js   # Sample data generator
│   ├── App.jsx          # Main app component
│   ├── main.jsx         # Entry point
│   └── index.css        # Global styles
├── public/              # Static assets
├── index.html           # HTML template
├── package.json         # Dependencies
├── vite.config.js       # Vite configuration
├── tailwind.config.js   # Tailwind configuration
└── README.md           # This file
```

## AI Recommendation Types

### 1. Restock Alerts
- Triggers when stock falls below minimum level
- Calculates recommended order quantity
- Estimates total cost
- Priority based on severity (critical if out of stock)

### 2. Reallocation Suggestions
- Identifies warehouses with surplus (>150% of average)
- Finds warehouses with shortage (<50% of average)
- Recommends optimal transfer quantities
- Helps balance inventory distribution

### 3. Demand Predictions
- Analyzes recent movement patterns
- Calculates turnover rates
- Identifies high-demand items (>30% turnover)
- Suggests increasing stock levels for trending items

### 4. Slow-Moving Inventory
- Detects items with no recent outbound movements
- Identifies overstocking situations
- Suggests promotional activities or redistribution

## Customization

### Adding Your Own Warehouses
1. Go to Warehouses page
2. Click "Add Warehouse"
3. Enter details and coordinates (you can use Google Maps to find lat/lng)

### Resetting Data
To clear all data and start fresh:
```javascript
// In browser console
localStorage.clear()
location.reload()
```

The app will regenerate sample data on next load.

### Changing Map Location
Edit `/src/pages/Dashboard.jsx` and update the MapContainer center coordinates:
```javascript
<MapContainer center={[YOUR_LAT, YOUR_LNG]} zoom={6}>
```

## Browser Compatibility

- Chrome/Edge: Full support
- Firefox: Full support
- Safari: Full support (camera may require HTTPS)
- Mobile: Responsive design, QR scanning works on mobile browsers

## Known Limitations (Demo)

- Uses browser localStorage (data persists locally only)
- No backend API or database
- AI recommendations are rule-based (not ML models)
- QR scanning requires camera permissions
- Mock data is regenerated if localStorage is cleared

## Future Enhancements

- Backend API integration (Node.js/Python)
- Real database (PostgreSQL/MongoDB)
- User authentication and roles
- Real-time collaboration
- Advanced ML models for demand forecasting
- Mobile app (React Native)
- Email notifications for alerts
- Export reports (PDF/Excel)
- Multi-language support

## Troubleshooting

### Camera Not Working for QR Scanning
- Ensure browser has camera permissions
- Use HTTPS in production (required for camera access)
- Try manual item selection as alternative

### Map Not Loading
- Check internet connection (Leaflet requires CDN)
- Verify OpenStreetMap tiles are accessible

### Data Not Persisting
- Check if browser allows localStorage
- Private/Incognito mode may restrict storage

## License

This is a demo application for educational and prototyping purposes.

## Support

For issues or questions, please check the code comments or modify as needed for your use case.

---

**Intellventory - Where Intelligence Meets Inventory**

Built with React, TailwindCSS, and Leaflet.js
