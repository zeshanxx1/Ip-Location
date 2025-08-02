/**
 * IP Address Tracker Application
 * Professional geolocation tool with interactive maps and device detection
 */

class IPTracker {
    constructor() {
        this.API_KEY = this.getAPIKey();
        this.map = null;
        this.currentMarker = null;
        this.searchHistory = this.loadSearchHistory();
        
        // Initialize UAParser if available
        try {
            this.parser = typeof UAParser !== 'undefined' ? new UAParser() : null;
        } catch (error) {
            console.warn('UAParser not available:', error);
            this.parser = null;
        }
        
        this.init();
    }

    /**
     * Get API key from environment or use fallback
     */
    getAPIKey() {
        // For production, the API key should be set as an environment variable
        // For demo purposes, we'll use the free tier which has limitations
        return 'YOUR_IPINFO_API_KEY'; // This should be replaced with actual API key
    }

    /**
     * Initialize the application
     */
    init() {
        this.setupEventListeners();
        this.setupThemeToggle();
        this.detectCurrentIP();
        this.renderSearchHistory();
        this.parseDeviceInfo();
        
        // Hide loading overlay after initialization
        setTimeout(() => {
            this.hideLoadingOverlay();
        }, 1000);
    }

    /**
     * Setup event listeners
     */
    setupEventListeners() {
        const searchBtn = document.getElementById('searchBtn');
        const ipInput = document.getElementById('ipInput');
        const detectCurrentIPBtn = document.getElementById('detectCurrentIP');
        const copyIPBtn = document.getElementById('copyIPBtn');
        const downloadReportBtn = document.getElementById('downloadReportBtn');
        const clearHistoryBtn = document.getElementById('clearHistoryBtn');
        const fullscreenMapBtn = document.getElementById('fullscreenMap');

        searchBtn.addEventListener('click', () => this.handleSearch());
        ipInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                this.handleSearch();
            }
        });
        
        detectCurrentIPBtn.addEventListener('click', () => this.detectCurrentIP());
        copyIPBtn.addEventListener('click', () => this.copyIP());
        downloadReportBtn.addEventListener('click', () => this.downloadReport());
        clearHistoryBtn.addEventListener('click', () => this.clearSearchHistory());
        fullscreenMapBtn.addEventListener('click', () => this.toggleFullscreenMap());

        // Input validation
        ipInput.addEventListener('input', (e) => this.validateIPInput(e.target));
    }

    /**
     * Setup theme toggle functionality
     */
    setupThemeToggle() {
        const themeToggle = document.getElementById('themeToggle');
        const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
        const savedTheme = localStorage.getItem('theme');
        
        // Set initial theme
        const initialTheme = savedTheme || (prefersDark ? 'dark' : 'light');
        this.setTheme(initialTheme);
        
        themeToggle.addEventListener('click', () => {
            const currentTheme = document.documentElement.getAttribute('data-theme');
            const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
            this.setTheme(newTheme);
        });

        // Listen for system theme changes
        window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (e) => {
            if (!localStorage.getItem('theme')) {
                this.setTheme(e.matches ? 'dark' : 'light');
            }
        });
    }

    /**
     * Set application theme
     */
    setTheme(theme) {
        document.documentElement.setAttribute('data-theme', theme);
        localStorage.setItem('theme', theme);
        
        const themeIcon = document.querySelector('#themeToggle i');
        themeIcon.className = theme === 'dark' ? 'fas fa-sun' : 'fas fa-moon';
    }

    /**
     * Validate IP address input
     */
    validateIPInput(input) {
        const ipPattern = /^(?:(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.){3}(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)$/;
        const value = input.value.trim();
        
        if (value && !ipPattern.test(value)) {
            input.setCustomValidity('Please enter a valid IP address (e.g., 192.168.1.1)');
        } else {
            input.setCustomValidity('');
        }
    }

    /**
     * Handle IP search
     */
    async handleSearch() {
        const ipInput = document.getElementById('ipInput');
        const ip = ipInput.value.trim();
        
        if (!ip) {
            this.showError('Please enter an IP address');
            return;
        }

        if (!this.isValidIP(ip)) {
            this.showError('Please enter a valid IP address');
            return;
        }

        this.showLoadingOverlay();
        this.hideError();

        try {
            const ipData = await this.fetchIPData(ip);
            this.displayResults(ipData);
            this.addToSearchHistory(ipData);
            this.renderSearchHistory();
            ipInput.value = '';
        } catch (error) {
            this.showError(error.message);
        } finally {
            this.hideLoadingOverlay();
        }
    }

    /**
     * Detect current user's IP address
     */
    async detectCurrentIP() {
        this.showLoadingOverlay();
        this.hideError();

        try {
            // First try to get IP from ipinfo.io
            const response = await fetch('https://ipinfo.io/json');
            if (!response.ok) {
                throw new Error('Failed to detect IP address');
            }
            
            const data = await response.json();
            this.displayResults(data);
            this.addToSearchHistory(data);
            this.renderSearchHistory();
            
            this.showToast('Current IP detected successfully!', 'success');
        } catch (error) {
            // Fallback to alternative services
            try {
                const fallbackResponse = await fetch('https://api.ipify.org?format=json');
                const fallbackData = await fallbackResponse.json();
                
                const ipData = await this.fetchIPData(fallbackData.ip);
                this.displayResults(ipData);
                this.addToSearchHistory(ipData);
                this.renderSearchHistory();
                
                this.showToast('Current IP detected successfully!', 'success');
            } catch (fallbackError) {
                this.showError('Unable to detect your IP address. Please try entering it manually.');
            }
        } finally {
            this.hideLoadingOverlay();
        }
    }

    /**
     * Fetch IP data from API
     */
    async fetchIPData(ip) {
        try {
            let url = `https://ipinfo.io/${ip}/json`;
            
            // Add API key if available
            if (this.API_KEY && this.API_KEY !== 'YOUR_IPINFO_API_KEY') {
                url += `?token=${this.API_KEY}`;
            }

            const response = await fetch(url);
            
            if (!response.ok) {
                if (response.status === 429) {
                    throw new Error('Rate limit exceeded. Please try again later.');
                } else if (response.status === 401) {
                    throw new Error('Invalid API key. Please check your configuration.');
                } else {
                    throw new Error(`API request failed with status ${response.status}`);
                }
            }

            const data = await response.json();
            
            if (data.error) {
                throw new Error(data.error.message || 'Invalid IP address or API error');
            }

            return data;
        } catch (error) {
            console.error('API Error:', error);
            throw new Error(error.message || 'Failed to fetch IP information');
        }
    }

    /**
     * Display IP results
     */
    displayResults(data) {
        const resultsSection = document.getElementById('resultsSection');
        
        // Update IP information
        document.getElementById('displayIP').textContent = data.ip || 'N/A';
        document.getElementById('displayLocation').textContent = 
            `${data.city || 'Unknown'}, ${data.region || ''} ${data.country || ''}`.trim();
        document.getElementById('displayCoordinates').textContent = 
            data.loc ? data.loc : 'N/A';
        document.getElementById('displayISP').textContent = data.org || 'N/A';
        document.getElementById('displayTimezone').textContent = data.timezone || 'N/A';
        document.getElementById('displayCountryCode').textContent = data.country || 'N/A';

        // Show results section
        resultsSection.classList.remove('hidden');
        resultsSection.classList.add('fade-in');

        // Update map
        this.updateMap(data);

        // Scroll to results
        resultsSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    /**
     * Parse and display device information
     */
    parseDeviceInfo() {
        if (this.parser) {
            try {
                const result = this.parser.getResult();
                
                document.getElementById('displayBrowser').textContent = 
                    `${result.browser.name || 'Unknown'} ${result.browser.version || ''}`.trim();
                document.getElementById('displayOS').textContent = 
                    `${result.os.name || 'Unknown'} ${result.os.version || ''}`.trim();
                document.getElementById('displayDevice').textContent = 
                    result.device.type || 'Desktop';
                document.getElementById('displayCPU').textContent = 
                    result.cpu.architecture || 'Unknown';
                document.getElementById('displayEngine').textContent = 
                    `${result.engine.name || 'Unknown'} ${result.engine.version || ''}`.trim();
            } catch (error) {
                console.warn('Error parsing device info:', error);
                this.setFallbackDeviceInfo();
            }
        } else {
            this.setFallbackDeviceInfo();
        }
        
        document.getElementById('displayUserAgent').textContent = 
            navigator.userAgent;
        document.getElementById('displayUserAgent').title = navigator.userAgent;
    }

    /**
     * Set fallback device information when UAParser is not available
     */
    setFallbackDeviceInfo() {
        const userAgent = navigator.userAgent;
        
        // Basic browser detection
        let browser = 'Unknown';
        if (userAgent.includes('Chrome')) browser = 'Chrome';
        else if (userAgent.includes('Firefox')) browser = 'Firefox';
        else if (userAgent.includes('Safari')) browser = 'Safari';
        else if (userAgent.includes('Edge')) browser = 'Edge';
        
        // Basic OS detection
        let os = 'Unknown';
        if (userAgent.includes('Windows')) os = 'Windows';
        else if (userAgent.includes('Mac')) os = 'macOS';
        else if (userAgent.includes('Linux')) os = 'Linux';
        else if (userAgent.includes('Android')) os = 'Android';
        else if (userAgent.includes('iOS')) os = 'iOS';
        
        // Basic device detection
        let device = 'Desktop';
        if (userAgent.includes('Mobile')) device = 'Mobile';
        else if (userAgent.includes('Tablet')) device = 'Tablet';
        
        document.getElementById('displayBrowser').textContent = browser;
        document.getElementById('displayOS').textContent = os;
        document.getElementById('displayDevice').textContent = device;
        document.getElementById('displayCPU').textContent = 'Unknown';
        document.getElementById('displayEngine').textContent = 'Unknown';
    }

    /**
     * Update map with location
     */
    updateMap(data) {
        const mapContainer = document.getElementById('map');
        
        if (!data.loc) {
            mapContainer.innerHTML = '<div class="map-error">Location coordinates not available</div>';
            return;
        }

        const [lat, lng] = data.loc.split(',').map(Number);

        // Initialize map if not already done
        if (!this.map) {
            this.map = L.map('map').setView([lat, lng], 10);
            
            L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
                attribution: '© OpenStreetMap contributors',
                maxZoom: 18
            }).addTo(this.map);
        } else {
            this.map.setView([lat, lng], 10);
        }

        // Remove existing marker
        if (this.currentMarker) {
            this.map.removeLayer(this.currentMarker);
        }

        // Add new marker
        this.currentMarker = L.marker([lat, lng]).addTo(this.map);
        
        // Create popup content
        const popupContent = `
            <div class="map-popup">
                <h4>${data.ip}</h4>
                <p><strong>Location:</strong> ${data.city || 'Unknown'}, ${data.region || ''} ${data.country || ''}</p>
                <p><strong>ISP:</strong> ${data.org || 'Unknown'}</p>
                <p><strong>Coordinates:</strong> ${lat}, ${lng}</p>
            </div>
        `;
        
        this.currentMarker.bindPopup(popupContent).openPopup();
    }

    /**
     * Copy IP address to clipboard
     */
    async copyIP() {
        const ipElement = document.getElementById('displayIP');
        const ip = ipElement.textContent;
        
        if (ip === '-' || ip === 'N/A') {
            this.showToast('No IP address to copy', 'warning');
            return;
        }

        try {
            await navigator.clipboard.writeText(ip);
            this.showToast('IP address copied to clipboard!', 'success');
        } catch (error) {
            // Fallback for older browsers
            const textArea = document.createElement('textarea');
            textArea.value = ip;
            document.body.appendChild(textArea);
            textArea.select();
            document.execCommand('copy');
            document.body.removeChild(textArea);
            
            this.showToast('IP address copied to clipboard!', 'success');
        }
    }

    /**
     * Download IP report as PDF
     */
    downloadReport() {
        const ip = document.getElementById('displayIP').textContent;
        
        if (ip === '-' || ip === 'N/A') {
            this.showToast('No data available to download', 'warning');
            return;
        }

        try {
            const { jsPDF } = window.jspdf;
            const doc = new jsPDF();
            
            // Title
            doc.setFontSize(20);
            doc.text('IP Address Report', 20, 30);
            
            // Current date
            doc.setFontSize(12);
            doc.text(`Generated on: ${new Date().toLocaleString()}`, 20, 50);
            
            // IP Information
            doc.setFontSize(16);
            doc.text('IP Information', 20, 70);
            
            doc.setFontSize(12);
            const ipInfo = [
                `IP Address: ${document.getElementById('displayIP').textContent}`,
                `Location: ${document.getElementById('displayLocation').textContent}`,
                `Coordinates: ${document.getElementById('displayCoordinates').textContent}`,
                `ISP/Organization: ${document.getElementById('displayISP').textContent}`,
                `Timezone: ${document.getElementById('displayTimezone').textContent}`,
                `Country Code: ${document.getElementById('displayCountryCode').textContent}`
            ];
            
            ipInfo.forEach((info, index) => {
                doc.text(info, 20, 85 + (index * 10));
            });
            
            // Device Information
            doc.setFontSize(16);
            doc.text('Device Information', 20, 160);
            
            doc.setFontSize(12);
            const deviceInfo = [
                `Browser: ${document.getElementById('displayBrowser').textContent}`,
                `Operating System: ${document.getElementById('displayOS').textContent}`,
                `Device Type: ${document.getElementById('displayDevice').textContent}`,
                `CPU Architecture: ${document.getElementById('displayCPU').textContent}`,
                `Engine: ${document.getElementById('displayEngine').textContent}`
            ];
            
            deviceInfo.forEach((info, index) => {
                doc.text(info, 20, 175 + (index * 10));
            });
            
            // Save PDF
            doc.save(`ip-report-${ip}-${new Date().toISOString().split('T')[0]}.pdf`);
            this.showToast('Report downloaded successfully!', 'success');
            
        } catch (error) {
            console.error('PDF generation error:', error);
            this.showToast('Failed to generate PDF report', 'error');
        }
    }

    /**
     * Add IP data to search history
     */
    addToSearchHistory(data) {
        const historyItem = {
            ip: data.ip,
            location: `${data.city || 'Unknown'}, ${data.region || ''} ${data.country || ''}`.trim(),
            timestamp: new Date().toISOString(),
            data: data
        };

        // Remove existing entry for the same IP
        this.searchHistory = this.searchHistory.filter(item => item.ip !== data.ip);
        
        // Add to beginning of array
        this.searchHistory.unshift(historyItem);
        
        // Keep only last 20 entries
        if (this.searchHistory.length > 20) {
            this.searchHistory = this.searchHistory.slice(0, 20);
        }
        
        this.saveSearchHistory();
    }

    /**
     * Render search history
     */
    renderSearchHistory() {
        const historyList = document.getElementById('historyList');
        
        if (this.searchHistory.length === 0) {
            historyList.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-search"></i>
                    <p>No search history yet. Start by tracking an IP address!</p>
                </div>
            `;
            return;
        }

        historyList.innerHTML = this.searchHistory.map(item => `
            <div class="history-item" onclick="ipTracker.loadHistoryItem('${item.ip}')">
                <div class="history-info">
                    <div class="history-ip">${item.ip}</div>
                    <div class="history-location">${item.location}</div>
                </div>
                <div class="history-timestamp">
                    ${this.formatRelativeTime(item.timestamp)}
                </div>
            </div>
        `).join('');
    }

    /**
     * Load history item
     */
    loadHistoryItem(ip) {
        const historyItem = this.searchHistory.find(item => item.ip === ip);
        if (historyItem) {
            this.displayResults(historyItem.data);
        }
    }

    /**
     * Clear search history
     */
    clearSearchHistory() {
        if (this.searchHistory.length === 0) {
            this.showToast('No history to clear', 'warning');
            return;
        }

        if (confirm('Are you sure you want to clear all search history?')) {
            this.searchHistory = [];
            this.saveSearchHistory();
            this.renderSearchHistory();
            this.showToast('Search history cleared', 'success');
        }
    }

    /**
     * Load search history from localStorage
     */
    loadSearchHistory() {
        try {
            const saved = localStorage.getItem('ipTrackerHistory');
            return saved ? JSON.parse(saved) : [];
        } catch (error) {
            console.error('Error loading search history:', error);
            return [];
        }
    }

    /**
     * Save search history to localStorage
     */
    saveSearchHistory() {
        try {
            localStorage.setItem('ipTrackerHistory', JSON.stringify(this.searchHistory));
        } catch (error) {
            console.error('Error saving search history:', error);
        }
    }

    /**
     * Toggle fullscreen map
     */
    toggleFullscreenMap() {
        const mapContainer = document.getElementById('map');
        const mapCard = mapContainer.closest('.map-card');
        const fullscreenBtn = document.getElementById('fullscreenMap');
        
        if (mapCard.classList.contains('fullscreen')) {
            mapCard.classList.remove('fullscreen');
            fullscreenBtn.innerHTML = '<i class="fas fa-expand"></i>';
            fullscreenBtn.title = 'Fullscreen Map';
        } else {
            mapCard.classList.add('fullscreen');
            fullscreenBtn.innerHTML = '<i class="fas fa-compress"></i>';
            fullscreenBtn.title = 'Exit Fullscreen';
        }
        
        // Resize map after DOM changes
        setTimeout(() => {
            if (this.map) {
                this.map.invalidateSize();
            }
        }, 300);
    }

    /**
     * Validate IP address format
     */
    isValidIP(ip) {
        const ipPattern = /^(?:(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.){3}(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)$/;
        return ipPattern.test(ip);
    }

    /**
     * Format relative time
     */
    formatRelativeTime(timestamp) {
        const now = new Date();
        const past = new Date(timestamp);
        const diffMs = now - past;
        const diffMins = Math.floor(diffMs / 60000);
        const diffHours = Math.floor(diffMs / 3600000);
        const diffDays = Math.floor(diffMs / 86400000);

        if (diffMins < 1) return 'Just now';
        if (diffMins < 60) return `${diffMins}m ago`;
        if (diffHours < 24) return `${diffHours}h ago`;
        if (diffDays < 7) return `${diffDays}d ago`;
        
        return past.toLocaleDateString();
    }

    /**
     * Show toast notification
     */
    showToast(message, type = 'success') {
        const toastContainer = document.getElementById('toastContainer');
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        
        const icon = type === 'success' ? 'fas fa-check-circle' : 
                    type === 'error' ? 'fas fa-exclamation-circle' : 
                    'fas fa-exclamation-triangle';
        
        toast.innerHTML = `
            <i class="${icon}"></i>
            <span>${message}</span>
        `;
        
        toastContainer.appendChild(toast);
        
        // Auto remove after 3 seconds
        setTimeout(() => {
            toast.style.animation = 'slideOut 0.3s ease-in forwards';
            setTimeout(() => {
                if (toast.parentNode) {
                    toast.parentNode.removeChild(toast);
                }
            }, 300);
        }, 3000);
    }

    /**
     * Show error message
     */
    showError(message) {
        const errorDisplay = document.getElementById('errorDisplay');
        const errorMessage = document.getElementById('errorMessage');
        
        errorMessage.textContent = message;
        errorDisplay.classList.remove('hidden');
    }

    /**
     * Hide error message
     */
    hideError() {
        const errorDisplay = document.getElementById('errorDisplay');
        errorDisplay.classList.add('hidden');
    }

    /**
     * Show loading overlay
     */
    showLoadingOverlay() {
        const overlay = document.getElementById('loadingOverlay');
        overlay.classList.remove('hidden');
    }

    /**
     * Hide loading overlay
     */
    hideLoadingOverlay() {
        const overlay = document.getElementById('loadingOverlay');
        overlay.classList.add('hidden');
    }
}

// Initialize the application when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.ipTracker = new IPTracker();
});

// Add fullscreen map styles
const fullscreenMapStyles = `
.map-card.fullscreen {
    position: fixed;
    top: 0;
    left: 0;
    width: 100vw;
    height: 100vh;
    z-index: 1000;
    border-radius: 0;
}

.map-card.fullscreen .map-container {
    height: calc(100vh - 80px);
    border-radius: 0;
}
`;

// Inject fullscreen styles
const styleSheet = document.createElement('style');
styleSheet.textContent = fullscreenMapStyles;
document.head.appendChild(styleSheet);

// Service Worker registration for PWA capabilities (optional)
if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('/sw.js')
            .then((registration) => {
                console.log('SW registered: ', registration);
            })
            .catch((registrationError) => {
                console.log('SW registration failed: ', registrationError);
            });
    });
}
