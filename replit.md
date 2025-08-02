# Overview

IP Address Tracker is a professional web application that provides comprehensive IP geolocation services with interactive mapping capabilities. The application automatically detects users' IP addresses and allows custom IP tracking with detailed information including location data, ISP details, timezone information, and device characteristics. It features an interactive map interface, search history, PDF report generation, and a modern responsive design with dark/light theme support.

# User Preferences

Preferred communication style: Simple, everyday language.

# System Architecture

## Frontend Architecture
The application follows a single-page application (SPA) architecture built with vanilla JavaScript using a class-based approach. The main `IPTracker` class encapsulates all functionality and manages state through instance properties. The UI is structured with semantic HTML5 elements and uses modern CSS with custom properties for theming.

## Component Structure
- **IPTracker Class**: Main application controller handling initialization, API calls, and user interactions
- **Map Integration**: Leaflet.js integration for interactive mapping with OpenStreetMap tiles
- **Theme System**: CSS custom properties enabling dynamic dark/light mode switching
- **Toast Notifications**: Custom notification system for user feedback
- **Local Storage**: Browser storage for search history persistence and theme preferences

## State Management
Application state is managed within the IPTracker class instance with properties for:
- Current IP data and location information
- Map instance and marker references
- Search history array
- Device information parsed from user agent
- Theme preferences

## Data Flow
1. User input triggers IP lookup via IPinfo.io API
2. Response data updates UI components synchronously
3. Map visualization updates with new coordinates
4. Search results are persisted to local storage
5. PDF reports are generated client-side using jsPDF

## Styling Architecture
Modern CSS architecture using:
- CSS Custom Properties for theming and consistent design tokens
- Flexbox and Grid for responsive layouts
- Mobile-first responsive design approach
- Component-based CSS organization
- Smooth transitions and animations for enhanced UX

# External Dependencies

## Core Libraries
- **Leaflet.js**: Interactive mapping library for location visualization
- **ua-parser-js**: User agent parsing for device detection and browser information
- **jsPDF**: Client-side PDF generation for downloadable reports
- **Font Awesome**: Icon library for UI elements
- **Google Fonts (Inter)**: Typography system

## API Services
- **IPinfo.io**: Primary geolocation API service for IP address data including location, ISP, and timezone information
- **OpenStreetMap**: Map tile provider for Leaflet.js mapping interface

## CDN Resources
All external dependencies are loaded via CDN for optimal performance and reduced bundle size. The application relies on internet connectivity for full functionality including API calls and external resources.

## Browser APIs
- **Geolocation API**: For enhanced location services (optional)
- **Local Storage API**: For persistent data storage of search history and preferences
- **Fetch API**: For making HTTP requests to geolocation services
- **Navigator API**: For device and browser detection capabilities