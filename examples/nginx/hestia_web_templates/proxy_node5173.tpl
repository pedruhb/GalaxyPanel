#=========================================================================#
# Custom Proxy Template for Node.js on Port 5173 (Sem SSL)
#=========================================================================#

server {
    listen %ip%:%proxy_port%;
    server_name %domain_idn%;
    error_log /var/log/apache2/domains/%domain_idn%.error.log error;

    include %home%/%user%/conf/web/%domain_idn%/nginx.forcessl.conf*;

    location ~ /\.(?!well-known\/|file) {
        deny all;
        return 404;
    }

    location / {

# 1. Permite qualquer domínio (API PÚBLICA)
    add_header 'Access-Control-Allow-Origin' '*';

    # 2. Permite os métodos HTTP necessários
    add_header 'Access-Control-Allow-Methods' 'GET, POST, OPTIONS, PUT, DELETE, PATCH';

    # 3. Permite cabeçalhos específicos incluindo Authorization
    add_header 'Access-Control-Allow-Headers' 'DNT,User-Agent,X-Requested-With,If-Modified-Since,Cache-Control,Content-Type,Range,Authorization,X-Requested-With';

    # 4. Permite credenciais (cookies, auth headers)
    add_header 'Access-Control-Allow-Credentials' 'true';

    # 5. Trata as requisições "preflight" (OPTIONS)
    if ($request_method = 'OPTIONS') {
        add_header 'Access-Control-Allow-Origin' '*';
        add_header 'Access-Control-Allow-Methods' 'GET, POST, OPTIONS, PUT, DELETE, PATCH';
        add_header 'Access-Control-Allow-Headers' 'DNT,User-Agent,X-Requested-With,If-Modified-Since,Cache-Control,Content-Type,Range,Authorization,X-Requested-With';
        add_header 'Access-Control-Allow-Credentials' 'true';
        add_header 'Access-Control-Max-Age' 1728000;
        add_header 'Content-Type' 'text/plain charset=UTF-8';
        add_header 'Content-Length' 0;
        return 204; # Retorna sucesso sem processar a requisição
    }

        # --- Proxy para o serviço Node.js local na porta 5173 ---
        proxy_pass http://127.0.0.1:5173$request_uri;

        # Headers Essenciais para o Proxy Reverso e SSL
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;

        # Suporte a WebSockets (Live Reload, etc.)
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";

        access_log /var/log/apache2/domains/%domain_idn%.log combined;
        access_log /var/log/apache2/domains/%domain_idn%.bytes bytes;
    }

    location /error/ {
        alias /home/%user%/web/%domain_idn%/document_errors/;
    }

    include %home%/%user%/conf/web/%domain_idn%/nginx.conf_*;
}