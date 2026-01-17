// ========================================
// MENU APP - Main Application Module
// Modern ES6+ JavaScript with clean architecture
// ========================================

// ========================================
// CONFIG & CONSTANTS
// ========================================
const CONFIG = {
    dataSource: './menu-data.json',
    cacheName: 'menu-cache-v1',
    cacheExpiry: 24 * 60 * 60 * 1000, // 24 hours
    analyticsId: 'G-W6GEQY8D28'
};

const DOM_SELECTORS = {
    loadingSpinner: '#loading-spinner',
    menuContainer: '#menu-container',
    errorState: '#error-state',
    offlineIndicator: '#offline-indicator',
    categoryNav: '#category-nav',
    menuContent: '#menu-content',
    featuredSection: '#featured-section',
    lastUpdated: '#last-updated',
    retryButton: '#retry-button'
};

// ========================================
// STATE MANAGEMENT
// ========================================
class MenuState {
    constructor() {
        this.menuData = null;
        this.isOnline = navigator.onLine;
        this.currentCategory = null;
        this.observers = [];
    }

    setMenuData(data) {
        this.menuData = data;
        this.notify('menuDataLoaded', data);
    }

    setOnlineStatus(status) {
        this.isOnline = status;
        this.notify('onlineStatusChanged', status);
    }

    setCurrentCategory(categoryId) {
        this.currentCategory = categoryId;
        this.notify('categoryChanged', categoryId);
    }

    subscribe(callback) {
        this.observers.push(callback);
    }

    notify(event, data) {
        this.observers.forEach(callback => callback(event, data));
    }
}

const appState = new MenuState();

// ========================================
// DATA LAYER - Fetch & Cache Management
// ========================================
class DataService {
    static async fetchMenuData() {
        try {
            // Try to get from cache first
            const cachedData = this.getCachedData();
            if (cachedData && !this.isCacheExpired()) {
                console.log('📦 Loading menu from cache');
                return cachedData;
            }

            // Fetch fresh data
            console.log('🌐 Fetching fresh menu data');
            const response = await fetch(CONFIG.dataSource);
            
            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }

            const data = await response.json();
            
            // Validate data structure
            if (!this.validateMenuData(data)) {
                throw new Error('Invalid menu data structure');
            }

            // Cache the data
            this.cacheData(data);
            
            return data;
        } catch (error) {
            console.error('❌ Error fetching menu data:', error);
            
            // Fallback to cached data even if expired
            const cachedData = this.getCachedData();
            if (cachedData) {
                console.log('⚠️ Using expired cache as fallback');
                appState.setOnlineStatus(false);
                return cachedData;
            }
            
            throw error;
        }
    }

    static validateMenuData(data) {
        return (
            data &&
            data.metadata &&
            Array.isArray(data.categories) &&
            data.categories.length > 0
        );
    }

    static cacheData(data) {
        try {
            const cacheObject = {
                data: data,
                timestamp: Date.now()
            };
            localStorage.setItem(CONFIG.cacheName, JSON.stringify(cacheObject));
        } catch (error) {
            console.warn('⚠️ Could not cache data:', error);
        }
    }

    static getCachedData() {
        try {
            const cached = localStorage.getItem(CONFIG.cacheName);
            if (!cached) return null;
            
            const { data } = JSON.parse(cached);
            return data;
        } catch (error) {
            console.warn('⚠️ Could not read cache:', error);
            return null;
        }
    }

    static isCacheExpired() {
        try {
            const cached = localStorage.getItem(CONFIG.cacheName);
            if (!cached) return true;
            
            const { timestamp } = JSON.parse(cached);
            return (Date.now() - timestamp) > CONFIG.cacheExpiry;
        } catch (error) {
            return true;
        }
    }

    static clearCache() {
        localStorage.removeItem(CONFIG.cacheName);
    }
}

// ========================================
// ANALYTICS SERVICE
// ========================================
class AnalyticsService {
    static trackEvent(eventName, eventParams = {}) {
        if (typeof gtag === 'function') {
            gtag('event', eventName, {
                ...eventParams,
                timestamp: new Date().toISOString()
            });
        }
    }

    static trackCategoryView(categoryId, categoryName) {
        this.trackEvent('view_category', {
            category_id: categoryId,
            category_name: categoryName
        });
    }

    static trackItemInteraction(itemId, itemName, categoryName) {
        this.trackEvent('menu_item_interaction', {
            item_id: itemId,
            item_name: itemName,
            category: categoryName
        });
    }

    static trackMenuLoad(loadTime, source) {
        this.trackEvent('menu_loaded', {
            load_time_ms: loadTime,
            data_source: source
        });
    }

    static trackError(errorType, errorMessage) {
        this.trackEvent('error', {
            error_type: errorType,
            error_message: errorMessage
        });
    }
}

// ========================================
// UI RENDERING SERVICE
// ========================================
class UIRenderer {
    static renderCategoryNavigation(categories) {
        const nav = document.querySelector(DOM_SELECTORS.categoryNav);
        
        const navList = document.createElement('ul');
        navList.className = 'category-nav-list';
        navList.setAttribute('role', 'tablist');

        categories.forEach((category, index) => {
            const li = document.createElement('li');
            li.setAttribute('role', 'presentation');
            
            const button = document.createElement('button');
            button.className = 'category-nav-button';
            button.setAttribute('role', 'tab');
            button.setAttribute('aria-selected', index === 0);
            button.setAttribute('aria-controls', `category-${category.id}`);
            button.dataset.categoryId = category.id;
            button.innerHTML = `${category.icon} ${category.name}`;
            
            button.addEventListener('click', () => {
                this.handleCategoryClick(category.id, category.name);
            });
            
            li.appendChild(button);
            navList.appendChild(li);
        });

        nav.appendChild(navList);
        
        // Set first category as active
        if (categories.length > 0) {
            appState.setCurrentCategory(categories[0].id);
        }
    }

    static handleCategoryClick(categoryId, categoryName) {
        // Update UI
        document.querySelectorAll('.category-nav-button').forEach(btn => {
            btn.classList.remove('active');
            btn.setAttribute('aria-selected', 'false');
        });
        
        const clickedButton = document.querySelector(`[data-category-id="${categoryId}"]`);
        if (clickedButton) {
            clickedButton.classList.add('active');
            clickedButton.setAttribute('aria-selected', 'true');
        }

        // Smooth scroll to category
        const categorySection = document.getElementById(`category-${categoryId}`);
        if (categorySection) {
            categorySection.scrollIntoView({ 
                behavior: 'smooth', 
                block: 'start' 
            });
        }

        // Track analytics
        AnalyticsService.trackCategoryView(categoryId, categoryName);
        
        // Update state
        appState.setCurrentCategory(categoryId);
    }

    static renderFeaturedItems(categories) {
        const featuredSection = document.querySelector(DOM_SELECTORS.featuredSection);
        
        // Collect all featured items
        const featuredItems = [];
        categories.forEach(category => {
            category.items.forEach(item => {
                if (item.featured && item.available) {
                    featuredItems.push({
                        ...item,
                        categoryName: category.name,
                        categoryIcon: category.icon
                    });
                }
            });
        });

        if (featuredItems.length === 0) {
            featuredSection.style.display = 'none';
            return;
        }

        const heading = document.createElement('h2');
        heading.textContent = '⭐ Destacados de la Casa';
        featuredSection.appendChild(heading);

        const itemsContainer = document.createElement('div');
        itemsContainer.className = 'featured-items';

        featuredItems.forEach(item => {
            const itemCard = this.createItemCard(item, true);
            itemsContainer.appendChild(itemCard);
        });

        featuredSection.appendChild(itemsContainer);
    }

    static renderMenuContent(categories) {
        const menuContent = document.querySelector(DOM_SELECTORS.menuContent);

        categories.forEach(category => {
            const section = document.createElement('section');
            section.className = 'category-section';
            section.id = `category-${category.id}`;
            section.setAttribute('role', 'tabpanel');
            section.setAttribute('aria-labelledby', `nav-${category.id}`);

            // Category header
            const header = document.createElement('div');
            header.className = 'category-header';
            header.innerHTML = `
                <span class="category-icon">${category.icon}</span>
                <h2 class="category-name">${category.name}</h2>
            `;
            section.appendChild(header);

            // Items grid
            const itemsGrid = document.createElement('div');
            itemsGrid.className = 'menu-items';

            category.items.forEach(item => {
                const itemCard = this.createItemCard(item);
                itemsGrid.appendChild(itemCard);
                
                // Add interaction tracking
                itemCard.addEventListener('click', () => {
                    AnalyticsService.trackItemInteraction(
                        item.id,
                        item.name,
                        category.name
                    );
                });
            });

            section.appendChild(itemsGrid);
            menuContent.appendChild(section);
        });
    }

    static createItemCard(item, isFeatured = false) {
        const article = document.createElement('article');
        article.className = `menu-item ${!item.available ? 'unavailable' : ''}`;
        article.setAttribute('data-item-id', item.id);

        const header = document.createElement('div');
        header.className = 'item-header';

        const name = document.createElement('h3');
        name.className = 'item-name';
        name.textContent = item.name;
        header.appendChild(name);

        if (isFeatured || item.featured) {
            const badge = document.createElement('span');
            badge.className = 'featured-badge';
            badge.textContent = '★ Popular';
            header.appendChild(badge);
        }

        article.appendChild(header);

        // Prices
        const pricesContainer = document.createElement('div');
        pricesContainer.className = 'item-prices';

        Object.entries(item.prices).forEach(([size, price]) => {
            const priceOption = document.createElement('div');
            priceOption.className = 'price-option';
            
            priceOption.innerHTML = `
                <span class="price-size">${size}</span>
                <span class="price-amount">${price}</span>
            `;
            
            pricesContainer.appendChild(priceOption);
        });

        article.appendChild(pricesContainer);

        return article;
    }

    static updateLastUpdated(date) {
        const element = document.querySelector(DOM_SELECTORS.lastUpdated);
        if (element && date) {
            const formattedDate = new Date(date).toLocaleDateString('es-MX', {
                year: 'numeric',
                month: 'long',
                day: 'numeric'
            });
            element.textContent = `Última actualización: ${formattedDate}`;
        }
    }

    static showLoading() {
        document.querySelector(DOM_SELECTORS.loadingSpinner).style.display = 'flex';
        document.querySelector(DOM_SELECTORS.menuContainer).style.display = 'none';
        document.querySelector(DOM_SELECTORS.errorState).style.display = 'none';
    }

    static showMenu() {
        document.querySelector(DOM_SELECTORS.loadingSpinner).style.display = 'none';
        document.querySelector(DOM_SELECTORS.menuContainer).style.display = 'block';
        document.querySelector(DOM_SELECTORS.errorState).style.display = 'none';
    }

    static showError() {
        document.querySelector(DOM_SELECTORS.loadingSpinner).style.display = 'none';
        document.querySelector(DOM_SELECTORS.menuContainer).style.display = 'none';
        document.querySelector(DOM_SELECTORS.errorState).style.display = 'flex';
    }

    static showOfflineIndicator() {
        const indicator = document.querySelector(DOM_SELECTORS.offlineIndicator);
        indicator.style.display = 'block';
        
        // Auto-hide after 5 seconds
        setTimeout(() => {
            indicator.style.display = 'none';
        }, 5000);
    }

    static hideOfflineIndicator() {
        document.querySelector(DOM_SELECTORS.offlineIndicator).style.display = 'none';
    }
}

// ========================================
// NETWORK MONITORING
// ========================================
class NetworkMonitor {
    static init() {
        window.addEventListener('online', () => {
            console.log('🟢 Connection restored');
            appState.setOnlineStatus(true);
            UIRenderer.hideOfflineIndicator();
        });

        window.addEventListener('offline', () => {
            console.log('🔴 Connection lost');
            appState.setOnlineStatus(false);
            UIRenderer.showOfflineIndicator();
        });
    }
}

// ========================================
// APP INITIALIZATION
// ========================================
class MenuApp {
    static async init() {
        const startTime = performance.now();
        
        try {
            console.log('🚀 Initializing Menu App...');
            
            // Show loading state
            UIRenderer.showLoading();
            
            // Initialize network monitoring
            NetworkMonitor.init();
            
            // Fetch menu data
            const menuData = await DataService.fetchMenuData();
            appState.setMenuData(menuData);
            
            // Render UI components
            UIRenderer.renderCategoryNavigation(menuData.categories);
            UIRenderer.renderFeaturedItems(menuData.categories);
            UIRenderer.renderMenuContent(menuData.categories);
            UIRenderer.updateLastUpdated(menuData.metadata.lastUpdated);
            
            // Show menu
            UIRenderer.showMenu();
            
            // Track analytics
            const loadTime = Math.round(performance.now() - startTime);
            const dataSource = DataService.isCacheExpired() ? 'network' : 'cache';
            AnalyticsService.trackMenuLoad(loadTime, dataSource);
            
            console.log(`✅ Menu loaded in ${loadTime}ms from ${dataSource}`);
            
        } catch (error) {
            console.error('❌ Failed to initialize app:', error);
            UIRenderer.showError();
            AnalyticsService.trackError('initialization_failed', error.message);
        }
    }

    static retry() {
        console.log('🔄 Retrying...');
        DataService.clearCache();
        this.init();
    }
}

// ========================================
// EVENT LISTENERS
// ========================================
document.addEventListener('DOMContentLoaded', () => {
    MenuApp.init();
    
    // Retry button
    const retryButton = document.querySelector(DOM_SELECTORS.retryButton);
    if (retryButton) {
        retryButton.addEventListener('click', () => MenuApp.retry());
    }
});

// State change observer for debugging
appState.subscribe((event, data) => {
    console.log(`📊 State change: ${event}`, data);
});

// Export for potential use in other modules
export { MenuApp, DataService, AnalyticsService, UIRenderer };
