#!/bin/bash

# =============================================================================
# GalaxyPanel v2 - Professional Linux Installation Script
# Compatible with Ubuntu/Debian and CentOS/RHEL
# Runs as a systemd service
# =============================================================================

set -euo pipefail

# -----------------------------------------------------------------------------
# Configuration Variables
# -----------------------------------------------------------------------------
SCRIPT_VERSION="2.0.0"
REQUIRED_NODE_VERSION="18"
REQUIRED_MEMORY="1024"  # MB
REQUIRED_DISK="2048"    # MB

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
PURPLE='\033[0;35m'
CYAN='\033[0;36m'
WHITE='\033[1;37m'
NC='\033[0m' # No Color

# -----------------------------------------------------------------------------
# Helper Functions
# -----------------------------------------------------------------------------
log() {
    echo -e "${GREEN}[$(date +'%Y-%m-%d %H:%M:%S')] $1${NC}"
}

info() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

warn() {
    echo -e "${YELLOW}[WARN]${NC} $1"
}

error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

section() {
    echo -e "\n${PURPLE}=== $1 ===${NC}"
}

sub_section() {
    echo -e "\n${CYAN}--- $1 ---${NC}"
}

# -----------------------------------------------------------------------------
# System Detection
# -----------------------------------------------------------------------------
detect_os() {
    if [[ -f /etc/os-release ]]; then
        . /etc/os-release
        OS=$ID
        VERSION=$VERSION_ID
    elif [[ -f /etc/redhat-release ]]; then
        OS="rhel"
        VERSION=$(cat /etc/redhat-release | sed 's/.*release \([0-9]\+\).*/\1/')
    elif [[ -f /etc/debian_version ]]; then
        OS="debian"
        VERSION=$(cat /etc/debian_version)
    else
        error "Unsupported operating system"
        exit 1
    fi

    case $OS in
        ubuntu|debian|raspbian)
            PACKAGE_MANAGER="apt"
            UPDATE_CMD="apt update"
            INSTALL_CMD="apt install -y"
            SERVICE_MANAGER="systemctl"
            ;;
        centos|rhel|fedora)
            PACKAGE_MANAGER="yum"
            if command -v dnf &> /dev/null; then
                PACKAGE_MANAGER="dnf"
                INSTALL_CMD="dnf install -y"
            else
                INSTALL_CMD="yum install -y"
            fi
            UPDATE_CMD="$PACKAGE_MANAGER check-update || true"
            SERVICE_MANAGER="systemctl"
            ;;
        *)
            error "Unsupported OS: $OS"
            exit 1
            ;;
    esac

    info "Detected OS: $OS $VERSION"
    info "Package Manager: $PACKAGE_MANAGER"
}

# -----------------------------------------------------------------------------
# System Requirements Check
# -----------------------------------------------------------------------------
check_requirements() {
    section "Checking System Requirements"

    # Check if running as root
    if [[ $EUID -eq 0 ]]; then
        error "This script should NOT be run as root for security reasons."
        error "Please run as a regular user with sudo privileges."
        exit 1
    fi

    # Check sudo access
    if ! sudo -n true 2>/dev/null; then
        warn "User does not have passwordless sudo access."
        info "You may be prompted for password during installation."
    fi

    # Check architecture
    ARCH=$(uname -m)
    if [[ "$ARCH" != "x86_64" && "$ARCH" != "aarch64" ]]; then
        warn "Unsupported architecture: $ARCH"
        warn "Installation may not work properly."
    fi

    # Check available memory
    TOTAL_MEMORY=$(free -m | awk 'NR==2{printf "%.0f", $2}')
    if [[ $TOTAL_MEMORY -lt $REQUIRED_MEMORY ]]; then
        warn "Low memory: ${TOTAL_MEMORY}MB (recommended: ${REQUIRED_MEMORY}MB+)"
    else
        info "Memory: ${TOTAL_MEMORY}MB ✓"
    fi

    # Check available disk space
    AVAILABLE_DISK=$(df / | awk 'NR==2{printf "%.0f", $4/1024}')
    if [[ $AVAILABLE_DISK -lt $REQUIRED_DISK ]]; then
        error "Insufficient disk space: ${AVAILABLE_DISK}GB available (required: ${REQUIRED_DISK}GB)"
        exit 1
    else
        info "Disk space: ${AVAILABLE_DISK}GB available ✓"
    fi

    # Check internet connection
    if ! ping -c 1 8.8.8.8 &> /dev/null; then
        error "No internet connection detected"
        exit 1
    fi

    success "System requirements check passed"
}

# -----------------------------------------------------------------------------
# Dependency Installation
# -----------------------------------------------------------------------------
install_dependencies() {
    section "Installing System Dependencies"

    # Update package list
    info "Updating package lists..."
    sudo $UPDATE_CMD

    # Install basic dependencies
    sub_section "Installing Basic Dependencies"
    sudo $INSTALL_CMD curl wget git unzip software-properties-common apt-transport-https ca-certificates gnupg lsb-release

    # Install Node.js
    sub_section "Installing Node.js $REQUIRED_NODE_VERSION"
    if ! command -v node &> /dev/null; then
        case $OS in
            ubuntu|debian)
                curl -fsSL https://deb.nodesource.com/setup_${REQUIRED_NODE_VERSION}.x | sudo -E bash -
                sudo $INSTALL_CMD nodejs
                ;;
            centos|rhel|fedora)
                curl -fsSL https://rpm.nodesource.com/setup_${REQUIRED_NODE_VERSION}.x | sudo -E bash -
                sudo $INSTALL_CMD nodejs
                ;;
        esac
    else
        local current_version=$(node -v | sed 's/v//')
        info "Node.js already installed: v$current_version"
    fi

    # Install Java
    sub_section "Installing Java 11 (OpenJDK)"
    if ! command -v java &> /dev/null; then
        case $OS in
            ubuntu|debian)
                sudo $INSTALL_CMD openjdk-11-jdk
                ;;
            centos|rhel|fedora)
                sudo $INSTALL_CMD java-11-openjdk-devel
                ;;
        esac
    else
        info "Java already installed: $(java -version 2>&1 | head -n 1)"
    fi

    # Install screen
    sub_section "Installing Screen"
    if ! command -v screen &> /dev/null; then
        sudo $INSTALL_CMD screen
    else
        info "Screen already installed"
    fi

    # Install MySQL/MariaDB client (for migrations)
    sub_section "Installing Database Client"
    case $OS in
        ubuntu|debian)
            sudo $INSTALL_CMD mysql-client
            ;;
        centos|rhel|fedora)
            sudo $INSTALL_CMD mysql
            ;;
    esac

    # Install additional tools
    sub_section "Installing Additional Tools"
    sudo $INSTALL_CMD htop iotop ncdu fail2ban ufw

    success "Dependencies installed successfully"
}

# -----------------------------------------------------------------------------
# HestiaCP Integration Check
# -----------------------------------------------------------------------------
check_hestiacp() {
    section "Checking HestiaCP Integration"

    # Check if HestiaCP is installed
    if [[ -d "/usr/local/hestia" ]]; then
        info "HestiaCP detected ✓"

        # Check HestiaCP status
        if sudo systemctl is-active hestia &> /dev/null; then
            info "HestiaCP service is running ✓"
        else
            warn "HestiaCP service is not running"
        fi

        # Check API access
        if curl -s "https://localhost:8083/api/" &> /dev/null; then
            info "HestiaCP API is accessible ✓"
        else
            warn "HestiaCP API is not accessible"
            warn "Make sure HestiaCP is properly configured"
        fi
    else
        warn "HestiaCP not detected in /usr/local/hestia"
        warn "GalaxyPanel requires HestiaCP to be installed on the same server"
        echo
        info "Please install HestiaCP first:"
        info "curl -s https://raw.githubusercontent.com/hestiacp/hestiacp/master/install/hst-install.sh | bash"
        echo
        read -p "Continue anyway? (y/N): " -n 1 -r
        echo
        if [[ ! $REPLY =~ ^[Yy]$ ]]; then
            exit 1
        fi
    fi
}

# -----------------------------------------------------------------------------
# Application Setup
# -----------------------------------------------------------------------------
setup_application() {
    section "Setting up GalaxyPanel Application"

    local install_dir="$HOME/galaxy-panel"
    local backup_dir="$HOME/galaxy-panel-backup"

    # Backup existing installation
    if [[ -d "$install_dir" ]]; then
        info "Backing up existing installation..."
        sudo mv "$install_dir" "$backup_dir.$(date +%Y%m%d_%H%M%S)"
    fi

    # Create installation directory
    mkdir -p "$install_dir"
    mkdir -p "$install_dir/uploads"
    mkdir -p "$install_dir/uploads/cms"
    mkdir -p "$install_dir/emulators"
    mkdir -p "$install_dir/backups"
    mkdir -p "$install_dir/logs"

    # Set proper permissions
    chmod 755 "$install_dir"
    chmod 755 "$install_dir/uploads"
    chmod 755 "$install_dir/emulators"

    success "Application directories created"
}

# -----------------------------------------------------------------------------
# Backend Setup
# -----------------------------------------------------------------------------
setup_backend() {
    sub_section "Setting up Backend (Node.js)"

    local backend_dir="$HOME/galaxy-panel/backend"

    # Copy backend files
    cp -r galaxy-panel-v2/backend/* "$backend_dir/"

    cd "$backend_dir"

    # Install dependencies
    info "Installing Node.js dependencies..."
    npm ci --production=false

    # Create environment file
    if [[ ! -f .env ]]; then
        cp env.example .env
        warn "Environment file created. Please configure your settings in $backend_dir/.env"
        warn "Required: database credentials, HestiaCP credentials, JWT secret"
    fi

    # Build application
    info "Building application..."
    npm run build

    success "Backend setup completed"
}

# -----------------------------------------------------------------------------
# Frontend Setup
# -----------------------------------------------------------------------------
setup_frontend() {
    sub_section "Setting up Frontend (Vue.js)"

    local frontend_dir="$HOME/galaxy-panel/frontend"

    # Copy frontend files
    cp -r galaxy-panel-v2/frontend/* "$frontend_dir/"

    cd "$frontend_dir"

    # Install dependencies
    info "Installing Node.js dependencies..."
    npm ci --production=false

    # Create environment file
    if [[ ! -f .env ]]; then
        cp env.example .env 2>/dev/null || true
    fi

    # Build for production
    info "Building frontend for production..."
    npm run build

    success "Frontend setup completed"
}

# -----------------------------------------------------------------------------
# Database Setup
# -----------------------------------------------------------------------------
setup_database() {
    section "Database Setup"

    # Check if MySQL/MariaDB is running
    if ! sudo systemctl is-active mysql mariadb &> /dev/null; then
        warn "MySQL/MariaDB service not detected"
        info "Please ensure MySQL/MariaDB is installed and running"
        info "GalaxyPanel requires a MySQL/MariaDB database"
        return 1
    fi

    info "Database service is running ✓"

    # Run migrations
    cd "$HOME/galaxy-panel/backend"
    info "Running database migrations..."

    if npm run migrate; then
        success "Database migrations completed"
    else
        error "Database migration failed"
        error "Please check your database configuration in .env file"
        return 1
    fi
}

# -----------------------------------------------------------------------------
# Service Configuration
# -----------------------------------------------------------------------------
setup_services() {
    section "Setting up System Services"

    local service_file="/etc/systemd/system/galaxypanel.service"
    local install_dir="$HOME/galaxy-panel"

    # Create systemd service
    info "Creating systemd service..."

    sudo tee "$service_file" > /dev/null << EOF
[Unit]
Description=GalaxyPanel v${SCRIPT_VERSION}
After=network.target mysql.service mariadb.service
Requires=network.target

[Service]
Type=simple
User=$USER
Group=$USER
WorkingDirectory=${install_dir}/backend
Environment=NODE_ENV=production
ExecStart=/usr/bin/node ${install_dir}/backend/dist/index.js
Restart=always
RestartSec=10

# Security settings
NoNewPrivileges=true
PrivateTmp=true
ProtectSystem=strict
ReadWritePaths=${install_dir}
ProtectHome=true

# Resource limits
MemoryLimit=512M
CPUQuota=50%

[Install]
WantedBy=multi-user.target
EOF

    # Set proper permissions
    sudo chmod 644 "$service_file"

    # Reload systemd
    sudo systemctl daemon-reload

    # Create log rotation
    sudo tee "/etc/logrotate.d/galaxypanel" > /dev/null << EOF
${install_dir}/logs/*.log {
    daily
    missingok
    rotate 7
    compress
    delaycompress
    notifempty
    create 644 $USER $USER
    postrotate
        systemctl reload galaxypanel
    endscript
}
EOF

    success "System services configured"
}

# -----------------------------------------------------------------------------
# Web Server Configuration
# -----------------------------------------------------------------------------
setup_web_server() {
    section "Web Server Configuration"

    # Check if nginx or apache is installed
    local web_server=""
    if command -v nginx &> /dev/null; then
        web_server="nginx"
    elif command -v apache2ctl &> /dev/null || command -v httpd &> /dev/null; then
        web_server="apache"
    fi

    if [[ -z "$web_server" ]]; then
        warn "No web server detected (nginx/apache)"
        info "Installing nginx..."
        sudo $INSTALL_CMD nginx

        if sudo systemctl enable nginx && sudo systemctl start nginx; then
            web_server="nginx"
        fi
    fi

    if [[ "$web_server" == "nginx" ]]; then
        setup_nginx
    elif [[ "$web_server" == "apache" ]]; then
        setup_apache
    fi
}

setup_nginx() {
    sub_section "Configuring Nginx"

    local nginx_conf="/etc/nginx/sites-available/galaxypanel"
    local install_dir="$HOME/galaxy-panel"

    # Create nginx configuration
    sudo tee "$nginx_conf" > /dev/null << EOF
# GalaxyPanel Frontend (Port 80)
server {
    listen 80;
    server_name _;

    root ${install_dir}/frontend/dist;
    index index.html;

    # Security headers
    add_header X-Frame-Options "SAMEORIGIN" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header X-XSS-Protection "1; mode=block" always;
    add_header Referrer-Policy "strict-origin-when-cross-origin" always;

    # Gzip compression
    gzip on;
    gzip_vary on;
    gzip_min_length 1024;
    gzip_types text/plain text/css text/xml text/javascript application/javascript application/xml+rss application/json;

    # Frontend routes (SPA)
    location / {
        try_files \$uri \$uri/ /index.html;
        expires 1y;
        add_header Cache-Control "public, immutable";
    }

    # API proxy to backend
    location /api/ {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade \$http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
        proxy_cache_bypass \$http_upgrade;
    }

    # Static files with caching
    location ~* \.(js|css|png|jpg|jpeg|gif|ico|svg|woff|woff2|ttf|eot)$ {
        expires 1y;
        add_header Cache-Control "public, immutable";
        access_log off;
    }

    # Security: Don't serve dotfiles
    location ~ /\. {
        deny all;
        access_log off;
        log_not_found off;
    }
}
EOF

    # Enable site
    sudo ln -sf "$nginx_conf" "/etc/nginx/sites-enabled/"
    sudo nginx -t

    if [[ $? -eq 0 ]]; then
        sudo systemctl reload nginx
        success "Nginx configured successfully"
    else
        error "Nginx configuration test failed"
        return 1
    fi
}

setup_apache() {
    sub_section "Configuring Apache"

    # Apache configuration would go here
    warn "Apache configuration not implemented yet"
    info "Please configure Apache manually to serve the frontend and proxy API requests"
}

# -----------------------------------------------------------------------------
# Firewall Configuration
# -----------------------------------------------------------------------------
setup_firewall() {
    section "Firewall Configuration"

    # Detect firewall
    local firewall=""
    if command -v ufw &> /dev/null; then
        firewall="ufw"
    elif command -v firewall-cmd &> /dev/null; then
        firewall="firewalld"
    elif command -v iptables &> /dev/null; then
        firewall="iptables"
    fi

    case $firewall in
        ufw)
            info "Configuring UFW..."
            sudo ufw allow 80/tcp
            sudo ufw allow 443/tcp
            sudo ufw --force enable
            ;;
        firewalld)
            info "Configuring firewalld..."
            sudo firewall-cmd --permanent --add-port=80/tcp
            sudo firewall-cmd --permanent --add-port=443/tcp
            sudo firewall-cmd --reload
            ;;
        iptables)
            info "Configuring iptables..."
            sudo iptables -A INPUT -p tcp --dport 80 -j ACCEPT
            sudo iptables -A INPUT -p tcp --dport 443 -j ACCEPT
            ;;
        *)
            warn "No firewall detected. Please configure manually."
            ;;
    esac

    success "Firewall configured"
}

# -----------------------------------------------------------------------------
# SSL Configuration (Optional)
# -----------------------------------------------------------------------------
setup_ssl() {
    section "SSL Configuration (Optional)"

    read -p "Configure SSL with Let's Encrypt? (y/N): " -n 1 -r
    echo
    if [[ $REPLY =~ ^[Yy]$ ]]; then
        if ! command -v certbot &> /dev/null; then
            info "Installing Certbot..."
            sudo $INSTALL_CMD certbot python3-certbot-nginx
        fi

        read -p "Enter your domain name: " domain
        if [[ -n "$domain" ]]; then
            sudo certbot --nginx -d "$domain"
            success "SSL configured for $domain"
        fi
    else
        info "SSL configuration skipped"
        info "You can configure SSL later with: sudo certbot --nginx -d yourdomain.com"
    fi
}

# -----------------------------------------------------------------------------
# Monitoring Setup
# -----------------------------------------------------------------------------
setup_monitoring() {
    section "Monitoring Setup"

    # Install monitoring tools
    sub_section "Installing Monitoring Tools"
    sudo $INSTALL_CMD prometheus-node-exporter

    # Enable and start node exporter
    sudo systemctl enable prometheus-node-exporter
    sudo systemctl start prometheus-node-exporter

    # Create monitoring script
    local monitor_script="$HOME/galaxy-panel/monitor.sh"

    cat > "$monitor_script" << 'EOF'
#!/bin/bash
# GalaxyPanel Monitoring Script

echo "=== GalaxyPanel System Monitor ==="
echo "Timestamp: $(date)"
echo

echo "=== Services Status ==="
systemctl is-active galaxypanel && echo "✓ GalaxyPanel: Running" || echo "✗ GalaxyPanel: Stopped"
systemctl is-active nginx && echo "✓ Nginx: Running" || echo "✗ Nginx: Stopped"
systemctl is-active mysql && echo "✓ MySQL: Running" || echo "✗ MySQL: Stopped"
systemctl is-active hestia && echo "✓ HestiaCP: Running" || echo "✗ HestiaCP: Stopped"
echo

echo "=== System Resources ==="
echo "CPU Usage: $(top -bn1 | grep "Cpu(s)" | sed "s/.*, *\([0-9.]*\)%* id.*/\1/" | awk '{print 100 - $1"%"}')"
echo "Memory: $(free -h | grep "^Mem:" | awk '{print $3 "/" $2}')"
echo "Disk Usage: $(df -h / | awk 'NR==2{print $3 "/" $2 " (" $5 ")"}')"
echo

echo "=== GalaxyPanel Processes ==="
ps aux | grep -E "(node|galaxypanel)" | grep -v grep || echo "No GalaxyPanel processes found"
echo

echo "=== Recent Logs ==="
tail -n 10 ~/galaxy-panel/logs/*.log 2>/dev/null || echo "No logs found"
EOF

    chmod +x "$monitor_script"

    success "Monitoring setup completed"
    info "Run '~/galaxy-panel/monitor.sh' to check system status"
}

# -----------------------------------------------------------------------------
# Backup Configuration
# -----------------------------------------------------------------------------
setup_backup() {
    section "Backup Configuration"

    local backup_script="$HOME/galaxy-panel/backup.sh"

    # Create backup script
    cat > "$backup_script" << 'EOF'
#!/bin/bash
# GalaxyPanel Backup Script

BACKUP_DIR="$HOME/galaxy-panel/backups"
TIMESTAMP=$(date +%Y%m%d_%H%M%S)
BACKUP_NAME="galaxypanel_$TIMESTAMP"

echo "=== GalaxyPanel Backup ==="
echo "Starting backup: $BACKUP_NAME"

# Create backup directory
mkdir -p "$BACKUP_DIR"

# Stop services for consistent backup
echo "Stopping GalaxyPanel..."
sudo systemctl stop galaxypanel

# Database backup
echo "Backing up database..."
mysqldump -u"$DB_USER" -p"$DB_PASSWORD" "$DB_NAME" > "$BACKUP_DIR/${BACKUP_NAME}_database.sql"

# Files backup
echo "Backing up files..."
tar -czf "$BACKUP_DIR/${BACKUP_NAME}_files.tar.gz" \
    -C "$HOME" galaxy-panel/uploads \
    -C "$HOME" galaxy-panel/emulators \
    --exclude="*.log"

# Start services again
echo "Starting GalaxyPanel..."
sudo systemctl start galaxypanel

# Cleanup old backups (keep last 7 days)
echo "Cleaning up old backups..."
find "$BACKUP_DIR" -name "*.sql" -mtime +7 -delete
find "$BACKUP_DIR" -name "*.tar.gz" -mtime +7 -delete

echo "Backup completed: $BACKUP_DIR/${BACKUP_NAME}"
echo "Total size: $(du -sh "$BACKUP_DIR" | cut -f1)"
EOF

    chmod +x "$backup_script"

    # Add to cron for daily backups
    (crontab -l ; echo "0 2 * * * $backup_script") | crontab -

    success "Backup configuration completed"
    info "Daily backups scheduled at 2:00 AM"
}

# -----------------------------------------------------------------------------
# Finalization
# -----------------------------------------------------------------------------
finalize_installation() {
    section "Finalizing Installation"

    # Create uninstall script
    create_uninstall_script

    # Display completion message
    echo
    success "🎉 GalaxyPanel v${SCRIPT_VERSION} installation completed!"
    echo
    info "=== Access Information ==="
    echo "• Frontend: http://$(hostname -I | awk '{print $1}')"
    echo "• API: http://$(hostname -I | awk '{print $1}')/api"
    echo "• Admin Panel: http://$(hostname -I | awk '{print $1}')/admin"
    echo
    info "=== Important Files ==="
    echo "• Installation: $HOME/galaxy-panel/"
    echo "• Configuration: $HOME/galaxy-panel/backend/.env"
    echo "• Logs: $HOME/galaxy-panel/logs/"
    echo "• Backups: $HOME/galaxy-panel/backups/"
    echo
    info "=== Service Management ==="
    echo "• Start: sudo systemctl start galaxypanel"
    echo "• Stop: sudo systemctl stop galaxypanel"
    echo "• Restart: sudo systemctl restart galaxypanel"
    echo "• Status: sudo systemctl status galaxypanel"
    echo
    info "=== Next Steps ==="
    echo "1. Configure the .env file with your database and HestiaCP credentials"
    echo "2. Run database migrations: cd ~/galaxy-panel/backend && npm run migrate"
    echo "3. Start the service: sudo systemctl start galaxypanel"
    echo "4. Access the web interface and create your admin account"
    echo "5. Configure SSL if needed: sudo certbot --nginx -d yourdomain.com"
    echo
    warn "⚠️  Remember to:"
    warn "• Change default passwords"
    warn "• Configure firewall rules"
    warn "• Set up monitoring and alerts"
    warn "• Regular backup verification"
    echo
    info "For support and documentation: https://github.com/your-repo/galaxy-panel"
}

create_uninstall_script() {
    local uninstall_script="$HOME/galaxy-panel/uninstall.sh"

    cat > "$uninstall_script" << 'EOF'
#!/bin/bash
# GalaxyPanel Uninstaller

echo "=== GalaxyPanel Uninstaller ==="
echo "This will completely remove GalaxyPanel from your system."
echo

read -p "Are you sure you want to continue? (yes/no): " confirm
if [[ "$confirm" != "yes" ]]; then
    echo "Uninstallation cancelled."
    exit 0
fi

echo "Stopping services..."
sudo systemctl stop galaxypanel
sudo systemctl disable galaxypanel

echo "Removing systemd service..."
sudo rm -f /etc/systemd/system/galaxypanel.service
sudo systemctl daemon-reload

echo "Removing web server configuration..."
sudo rm -f /etc/nginx/sites-available/galaxypanel
sudo rm -f /etc/nginx/sites-enabled/galaxypanel
sudo systemctl reload nginx

echo "Removing application files..."
rm -rf ~/galaxy-panel

echo "Removing cron jobs..."
crontab -l | grep -v "galaxy-panel" | crontab -

echo "Uninstallation completed."
echo "Note: Database and uploaded files were not removed."
echo "Remove them manually if needed."
EOF

    chmod +x "$uninstall_script"
}

# -----------------------------------------------------------------------------
# Main Installation Function
# -----------------------------------------------------------------------------
main() {
    echo "╔══════════════════════════════════════════════════════════════╗"
    echo "║                                                              ║"
    echo "║                GalaxyPanel v${SCRIPT_VERSION}                       ║"
    echo "║              Professional Linux Installer                    ║"
    echo "║                                                              ║"
    echo "╚══════════════════════════════════════════════════════════════╝"
    echo

    # Run installation steps
    detect_os
    check_requirements
    check_hestiacp
    install_dependencies
    setup_application
    setup_backend
    setup_frontend
    setup_database
    setup_services
    setup_web_server
    setup_firewall
    setup_ssl
    setup_monitoring
    setup_backup
    finalize_installation

    echo
    echo "╔══════════════════════════════════════════════════════════════╗"
    echo "║                                                              ║"
    echo "║                Installation Completed!                      ║"
    echo "║                                                              ║"
    echo "╚══════════════════════════════════════════════════════════════╝"
}

# -----------------------------------------------------------------------------
# Run Installation
# -----------------------------------------------------------------------------
main "$@"