# Configurações recomendadas
IIS 10, PHP 7.4 e MariaDB 10.5+

# Extensões PHP Necessárias
```extension=mbstring
extension=openssl
extension=pdo_mysql
extension=sockets
extension=curl
extension=zip
extension=ssh2
```

# Requerimentos
comando "mysql" no cmd deve funcionar, então adicione o "C:\Program Files\MariaDB x\bin" como Environment Variables.
configure o acesso remoto do mysql e o firewall entre o servidor da hospedagem e do emulador (bind-address = 0.0.0.0 na config do mysql)
o package no vesta deve ter o SSH Access: bash