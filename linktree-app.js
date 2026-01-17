// =============================================
// LINKTREE APP - Brew Coffee & Tea Spot
// =============================================

// =============================================
// INTERSECTION OBSERVER - LAZY LOADING
// =============================================
class LazyLoader {
    constructor() {
        this.imageObserver = new IntersectionObserver(
            (entries, observer) => {
                entries.forEach(entry => {
                    if (entry.isIntersecting) {
                        const img = entry.target;
                        this.loadImage(img);
                        observer.unobserve(img);
                    }
                });
            },
            {
                rootMargin: '50px'
            }
        );
        
        this.init();
    }

    loadImage(img) {
        const src = img.getAttribute('src');
        if (!src) return;

        img.classList.add('loading');
        
        const tempImg = new Image();
        tempImg.onload = () => {
            img.src = src;
            img.classList.remove('loading');
            img.classList.add('loaded');
        };
        tempImg.src = src;
    }

    init() {
        const images = document.querySelectorAll('img[loading="lazy"]');
        images.forEach(img => this.imageObserver.observe(img));
    }
}

// =============================================
// SCROLL ANIMATIONS
// =============================================
class ScrollAnimations {
    constructor() {
        this.elements = document.querySelectorAll('[data-animate]');
        this.init();
    }

    init() {
        const observer = new IntersectionObserver(
            (entries) => {
                entries.forEach(entry => {
                    if (entry.isIntersecting) {
                        entry.target.classList.add('animated');
                    }
                });
            },
            {
                threshold: 0.1
            }
        );

        this.elements.forEach(el => observer.observe(el));
    }
}

// =============================================
// ANALYTICS HELPER
// =============================================
class Analytics {
    static trackGalleryView() {
        if (typeof gtag === 'function') {
            const observer = new IntersectionObserver(
                (entries) => {
                    entries.forEach(entry => {
                        if (entry.isIntersecting && entry.intersectionRatio > 0.5) {
                            gtag('event', 'gallery_view', {
                                'event_category': 'engagement',
                                'timestamp': new Date().toISOString()
                            });
                            observer.disconnect();
                        }
                    });
                },
                { threshold: 0.5 }
            );

            const gallery = document.querySelector('.gallery-section');
            if (gallery) {
                observer.observe(gallery);
            }
        }
    }

    static trackScheduleView() {
        if (typeof gtag === 'function') {
            const observer = new IntersectionObserver(
                (entries) => {
                    entries.forEach(entry => {
                        if (entry.isIntersecting) {
                            gtag('event', 'schedule_view', {
                                'event_category': 'engagement',
                                'timestamp': new Date().toISOString()
                            });
                            observer.disconnect();
                        }
                    });
                },
                { threshold: 0.5 }
            );

            const schedule = document.querySelector('.info-section');
            if (schedule) {
                observer.observe(schedule);
            }
        }
    }

    static trackTimeOnPage() {
        const startTime = Date.now();
        
        window.addEventListener('beforeunload', () => {
            const timeSpent = Math.round((Date.now() - startTime) / 1000);
            
            if (typeof gtag === 'function') {
                gtag('event', 'time_on_page', {
                    'event_category': 'engagement',
                    'value': timeSpent,
                    'event_label': `${timeSpent} seconds`
                });
            }
        });
    }
}

// =============================================
// PERFORMANCE MONITORING
// =============================================
class PerformanceMonitor {
    static logMetrics() {
        if ('performance' in window) {
            window.addEventListener('load', () => {
                setTimeout(() => {
                    const perfData = window.performance.timing;
                    const pageLoadTime = perfData.loadEventEnd - perfData.navigationStart;
                    const connectTime = perfData.responseEnd - perfData.requestStart;
                    const renderTime = perfData.domComplete - perfData.domLoading;

                    console.log('📊 Performance Metrics:');
                    console.log(`Total Load Time: ${pageLoadTime}ms`);
                    console.log(`Connect Time: ${connectTime}ms`);
                    console.log(`Render Time: ${renderTime}ms`);

                    // Track in Analytics
                    if (typeof gtag === 'function' && pageLoadTime > 0) {
                        gtag('event', 'page_performance', {
                            'event_category': 'performance',
                            'page_load_time': pageLoadTime,
                            'connect_time': connectTime,
                            'render_time': renderTime
                        });
                    }
                }, 0);
            });
        }
    }
}

// =============================================
// HOVER EFFECTS ENHANCEMENT
// =============================================
class HoverEffects {
    constructor() {
        this.addParallaxEffect();
        this.addGlowEffect();
    }

    addParallaxEffect() {
        const cards = document.querySelectorAll('.link-card, .featured-link');
        
        cards.forEach(card => {
            card.addEventListener('mousemove', (e) => {
                const rect = card.getBoundingClientRect();
                const x = e.clientX - rect.left;
                const y = e.clientY - rect.top;
                
                const centerX = rect.width / 2;
                const centerY = rect.height / 2;
                
                const rotateX = (y - centerY) / 20;
                const rotateY = (centerX - x) / 20;
                
                card.style.transform = `
                    perspective(1000px) 
                    rotateX(${rotateX}deg) 
                    rotateY(${rotateY}deg) 
                    translateY(-4px)
                `;
            });
            
            card.addEventListener('mouseleave', () => {
                card.style.transform = '';
            });
        });
    }

    addGlowEffect() {
        const featuredLink = document.querySelector('.featured-link');
        
        if (featuredLink) {
            featuredLink.addEventListener('mousemove', (e) => {
                const rect = featuredLink.getBoundingClientRect();
                const x = e.clientX - rect.left;
                const y = e.clientY - rect.top;
                
                featuredLink.style.setProperty('--mouse-x', `${x}px`);
                featuredLink.style.setProperty('--mouse-y', `${y}px`);
            });
        }
    }
}

// =============================================
// NETWORK STATUS MONITOR
// =============================================
class NetworkMonitor {
    constructor() {
        this.init();
    }

    init() {
        window.addEventListener('online', () => {
            console.log('🟢 Connection restored');
            this.showNotification('Conexión restaurada', 'success');
        });

        window.addEventListener('offline', () => {
            console.log('🔴 Connection lost');
            this.showNotification('Sin conexión a internet', 'warning');
        });
    }

    showNotification(message, type) {
        // Simple toast notification (optional enhancement)
        console.log(`[${type.toUpperCase()}] ${message}`);
    }
}

// =============================================
// INIT APP
// =============================================
class LinktreeApp {
    static init() {
        console.log('🚀 Linktree App initialized');
        
        // Initialize features
        new LazyLoader();
        new ScrollAnimations();
        new HoverEffects();
        new NetworkMonitor();
        
        // Track analytics
        Analytics.trackGalleryView();
        Analytics.trackScheduleView();
        Analytics.trackTimeOnPage();
        
        // Monitor performance
        PerformanceMonitor.logMetrics();
        
        console.log('✅ All features loaded');
    }
}

// =============================================
// START
// =============================================
document.addEventListener('DOMContentLoaded', () => {
    LinktreeApp.init();
});

// Export for potential use
export { LinktreeApp, Analytics };
