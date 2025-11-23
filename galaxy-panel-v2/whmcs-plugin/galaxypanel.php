<?php
/**
 * GalaxyPanel WHMCS Module
 *
 * Integration between WHMCS and GalaxyPanel for automated Habbo hotel provisioning
 *
 * @package     GalaxyPanel
 * @author      GalaxyPanel Team
 * @copyright   2025 GalaxyPanel
 * @license     MIT
 * @version     1.0.0
 */

if (!defined("WHMCS")) {
    die("This file cannot be accessed directly");
}

// Module metadata
function galaxypanel_MetaData()
{
    return array(
        'DisplayName' => 'GalaxyPanel - Habbo Hotels',
        'APIVersion' => '1.1',
        'RequiresServer' => true,
        'DefaultNonSSLPort' => '80',
        'DefaultSSLPort' => '443',
        'ServiceSingleSignOnLabel' => 'Login to Panel',
        'AdminSingleSignOnLabel' => 'Login to Panel as Admin',
    );
}

// Module configuration
function galaxypanel_ConfigOptions()
{
    return array(
        // Basic Configuration
        'Server Hostname' => array(
            'Type' => 'text',
            'Size' => '50',
            'Default' => '',
            'Description' => 'Hostname or IP of the GalaxyPanel server',
        ),
        'Server Port' => array(
            'Type' => 'text',
            'Size' => '10',
            'Default' => '80',
            'Description' => 'Port of the GalaxyPanel server (usually 80 or 443)',
        ),
        'API Key' => array(
            'Type' => 'password',
            'Size' => '50',
            'Default' => '',
            'Description' => 'API Key for GalaxyPanel authentication',
        ),
        'API Secret' => array(
            'Type' => 'password',
            'Size' => '50',
            'Default' => '',
            'Description' => 'API Secret for GalaxyPanel authentication',
        ),

        // Reseller Configuration
        'Reseller Plan' => array(
            'Type' => 'dropdown',
            'Options' => 'Basic,Professional,Enterprise',
            'Default' => 'Basic',
            'Description' => 'Default reseller plan for new accounts',
        ),

        // Hotel Configuration
        'Default Hotel Name' => array(
            'Type' => 'text',
            'Size' => '30',
            'Default' => 'My Habbo Hotel',
            'Description' => 'Default hotel name template',
        ),
        'Max Users' => array(
            'Type' => 'dropdown',
            'Options' => '100,500,1000,2000,5000,10000',
            'Default' => '1000',
            'Description' => 'Maximum users per hotel',
        ),

        // Email Configuration
        'Welcome Email' => array(
            'Type' => 'yesno',
            'Default' => 'yes',
            'Description' => 'Send welcome email with login details',
        ),

        // Advanced Configuration
        'Debug Mode' => array(
            'Type' => 'yesno',
            'Default' => 'no',
            'Description' => 'Enable debug logging',
        ),
    );
}

// Test connection to server
function galaxypanel_TestConnection(array $params)
{
    try {
        $api = new GalaxyPanelAPI($params);
        $response = $api->testConnection();

        if ($response['success']) {
            return array(
                'success' => true,
                'msg' => 'Connection successful! API is responding correctly.',
            );
        } else {
            return array(
                'success' => false,
                'error' => 'Connection failed: ' . ($response['message'] ?? 'Unknown error'),
            );
        }
    } catch (Exception $e) {
        return array(
            'success' => false,
            'error' => 'Connection error: ' . $e->getMessage(),
        );
    }
}

// Create account
function galaxypanel_CreateAccount(array $params)
{
    try {
        $api = new GalaxyPanelAPI($params);

        // Prepare account data
        $accountData = array(
            'username' => $params['username'],
            'email' => $params['clientsdetails']['email'],
            'firstname' => $params['clientsdetails']['firstname'],
            'lastname' => $params['clientsdetails']['lastname'],
            'companyname' => $params['clientsdetails']['companyname'],
            'plan' => $params['configoption2'], // Reseller Plan
            'max_users' => intval($params['configoption5']), // Max Users
            'service_id' => $params['serviceid'],
            'domain' => $params['domain'],
        );

        // Create account in GalaxyPanel
        $response = $api->createAccount($accountData);

        if ($response['success']) {
            // Store the GalaxyPanel account ID
            $accountId = $response['data']['account_id'];
            update_query(
                "tblhosting",
                array("username" => $accountId),
                array("id" => $params['serviceid'])
            );

            // Send welcome email if enabled
            if ($params['configoption7'] === 'yes') {
                galaxypanel_SendWelcomeEmail($params, $response['data']);
            }

            // Log success
            galaxypanel_LogActivity($params['serviceid'], 'Account created successfully in GalaxyPanel');

            return 'success';
        } else {
            throw new Exception($response['message'] ?? 'Failed to create account');
        }

    } catch (Exception $e) {
        galaxypanel_LogActivity($params['serviceid'], 'Account creation failed: ' . $e->getMessage());
        return $e->getMessage();
    }
}

// Suspend account
function galaxypanel_SuspendAccount(array $params)
{
    try {
        $api = new GalaxyPanelAPI($params);
        $accountId = galaxypanel_GetAccountId($params);

        $response = $api->suspendAccount($accountId);

        if ($response['success']) {
            galaxypanel_LogActivity($params['serviceid'], 'Account suspended successfully');
            return 'success';
        } else {
            throw new Exception($response['message'] ?? 'Failed to suspend account');
        }

    } catch (Exception $e) {
        galaxypanel_LogActivity($params['serviceid'], 'Account suspension failed: ' . $e->getMessage());
        return $e->getMessage();
    }
}

// Unsuspend account
function galaxypanel_UnsuspendAccount(array $params)
{
    try {
        $api = new GalaxyPanelAPI($params);
        $accountId = galaxypanel_GetAccountId($params);

        $response = $api->unsuspendAccount($accountId);

        if ($response['success']) {
            galaxypanel_LogActivity($params['serviceid'], 'Account unsuspended successfully');
            return 'success';
        } else {
            throw new Exception($response['message'] ?? 'Failed to unsuspend account');
        }

    } catch (Exception $e) {
        galaxypanel_LogActivity($params['serviceid'], 'Account unsuspension failed: ' . $e->getMessage());
        return $e->getMessage();
    }
}

// Terminate account
function galaxypanel_TerminateAccount(array $params)
{
    try {
        $api = new GalaxyPanelAPI($params);
        $accountId = galaxypanel_GetAccountId($params);

        $response = $api->terminateAccount($accountId);

        if ($response['success']) {
            galaxypanel_LogActivity($params['serviceid'], 'Account terminated successfully');
            return 'success';
        } else {
            throw new Exception($response['message'] ?? 'Failed to terminate account');
        }

    } catch (Exception $e) {
        galaxypanel_LogActivity($params['serviceid'], 'Account termination failed: ' . $e->getMessage());
        return $e->getMessage();
    }
}

// Change package
function galaxypanel_ChangePackage(array $params)
{
    try {
        $api = new GalaxyPanelAPI($params);
        $accountId = galaxypanel_GetAccountId($params);

        $response = $api->changePackage($accountId, array(
            'plan' => $params['configoption2'],
            'max_users' => intval($params['configoption5']),
        ));

        if ($response['success']) {
            galaxypanel_LogActivity($params['serviceid'], 'Package changed successfully');
            return 'success';
        } else {
            throw new Exception($response['message'] ?? 'Failed to change package');
        }

    } catch (Exception $e) {
        galaxypanel_LogActivity($params['serviceid'], 'Package change failed: ' . $e->getMessage());
        return $e->getMessage();
    }
}

// Client area output
function galaxypanel_ClientArea(array $params)
{
    try {
        $api = new GalaxyPanelAPI($params);
        $accountId = galaxypanel_GetAccountId($params);

        // Get account status
        $statusResponse = $api->getAccountStatus($accountId);

        $output = '
        <div class="galaxypanel-client-area">
            <h3>GalaxyPanel - Habbo Hotel</h3>

            <div class="status-info">
                <strong>Status:</strong> ' . ($statusResponse['data']['status'] ?? 'Unknown') . '<br>
                <strong>Hotel Name:</strong> ' . ($statusResponse['data']['hotel_name'] ?? 'N/A') . '<br>
                <strong>Max Users:</strong> ' . ($statusResponse['data']['max_users'] ?? 'N/A') . '<br>
                <strong>Created:</strong> ' . ($statusResponse['data']['created_at'] ?? 'N/A') . '
            </div>

            <div class="action-buttons">
                <a href="' . galaxypanel_GetLoginUrl($params) . '" target="_blank" class="btn btn-primary">
                    <i class="fa fa-sign-in"></i> Login to Panel
                </a>
                <a href="' . galaxypanel_GetHotelUrl($params) . '" target="_blank" class="btn btn-success">
                    <i class="fa fa-gamepad"></i> Enter Hotel
                </a>
            </div>
        </div>

        <style>
        .galaxypanel-client-area {
            background: #f8f9fa;
            padding: 20px;
            border-radius: 8px;
            margin: 20px 0;
        }
        .status-info {
            margin-bottom: 20px;
            line-height: 1.6;
        }
        .action-buttons {
            display: flex;
            gap: 10px;
        }
        .action-buttons .btn {
            padding: 10px 20px;
            text-decoration: none;
            border-radius: 5px;
            display: inline-flex;
            align-items: center;
            gap: 8px;
        }
        .btn-primary {
            background: #007bff;
            color: white;
        }
        .btn-success {
            background: #28a745;
            color: white;
        }
        </style>';

        return $output;

    } catch (Exception $e) {
        return '<div class="alert alert-danger">Error loading account information: ' . $e->getMessage() . '</div>';
    }
}

// Admin area output
function galaxypanel_AdminLink(array $params)
{
    return galaxypanel_GetLoginUrl($params);
}

// Single sign-on
function galaxypanel_ServiceSingleSignOn(array $params)
{
    try {
        $api = new GalaxyPanelAPI($params);
        $accountId = galaxypanel_GetAccountId($params);

        $response = $api->generateLoginToken($accountId);

        if ($response['success']) {
            $loginUrl = $params['serverhostname'] . ':' . $params['serverport'] . '/login?token=' . $response['data']['token'];
            header('Location: ' . $loginUrl);
            exit;
        } else {
            throw new Exception('Failed to generate login token');
        }

    } catch (Exception $e) {
        return '<div class="alert alert-danger">SSO Error: ' . $e->getMessage() . '</div>';
    }
}

// Admin single sign-on
function galaxypanel_AdminSingleSignOn(array $params)
{
    try {
        $api = new GalaxyPanelAPI($params);

        $response = $api->generateAdminLoginToken();

        if ($response['success']) {
            $loginUrl = $params['serverhostname'] . ':' . $params['serverport'] . '/admin/login?token=' . $response['data']['token'];
            header('Location: ' . $loginUrl);
            exit;
        } else {
            throw new Exception('Failed to generate admin login token');
        }

    } catch (Exception $e) {
        return '<div class="alert alert-danger">Admin SSO Error: ' . $e->getMessage() . '</div>';
    }
}

// Usage update
function galaxypanel_UsageUpdate(array $params)
{
    try {
        $api = new GalaxyPanelAPI($params);
        $accountId = galaxypanel_GetAccountId($params);

        $response = $api->getUsageStats($accountId);

        if ($response['success']) {
            $usage = $response['data'];

            // Update WHMCS with current usage
            update_query(
                "tblhosting",
                array(
                    "diskusage" => $usage['disk_usage'] ?? 0,
                    "disklimit" => $usage['disk_limit'] ?? 0,
                    "bwusage" => $usage['bandwidth_usage'] ?? 0,
                    "bwlimit" => $usage['bandwidth_limit'] ?? 0,
                ),
                array("id" => $params['serviceid'])
            );

            return array(
                'success' => true,
                'usage' => $usage,
            );
        } else {
            return array(
                'success' => false,
                'error' => $response['message'] ?? 'Failed to get usage stats',
            );
        }

    } catch (Exception $e) {
        return array(
            'success' => false,
            'error' => $e->getMessage(),
        );
    }
}

// Helper functions
function galaxypanel_GetAccountId(array $params)
{
    $result = select_query("tblhosting", "username", array("id" => $params['serviceid']));
    $data = mysql_fetch_array($result);
    return $data['username'];
}

function galaxypanel_GetLoginUrl(array $params)
{
    return 'http' . ($params['serverport'] == '443' ? 's' : '') . '://' .
           $params['serverhostname'] . ':' . $params['serverport'] . '/login';
}

function galaxypanel_GetHotelUrl(array $params)
{
    return 'http' . ($params['serverport'] == '443' ? 's' : '') . '://' .
           $params['domain'] . '/client';
}

function galaxypanel_SendWelcomeEmail(array $params, array $accountData)
{
    $emailTemplate = '
    <h2>Welcome to Your Habbo Hotel!</h2>
    <p>Dear {firstname} {lastname},</p>
    <p>Your Habbo hotel has been successfully created!</p>
    <p><strong>Hotel Details:</strong></p>
    <ul>
        <li>Hotel Name: {hotel_name}</li>
        <li>Domain: {domain}</li>
        <li>Max Users: {max_users}</li>
    </ul>
    <p><strong>Login Information:</strong></p>
    <ul>
        <li>Panel URL: {panel_url}</li>
        <li>Hotel URL: {hotel_url}</li>
        <li>Username: {username}</li>
    </ul>
    <p>You can now start configuring your hotel!</p>
    <p>Best regards,<br>GalaxyPanel Team</p>';

    $emailData = array(
        'firstname' => $params['clientsdetails']['firstname'],
        'lastname' => $params['clientsdetails']['lastname'],
        'hotel_name' => $accountData['hotel_name'] ?? $params['configoption4'],
        'domain' => $params['domain'],
        'max_users' => $params['configoption5'],
        'panel_url' => galaxypanel_GetLoginUrl($params),
        'hotel_url' => galaxypanel_GetHotelUrl($params),
        'username' => $params['username'],
    );

    // Send email using WHMCS
    sendMessage('GalaxyPanel Welcome Email', $params['serviceid'], $emailData);
}

function galaxypanel_LogActivity($serviceId, $message)
{
    logActivity('GalaxyPanel: ' . $message, $serviceId);
}

// API Helper Class
class GalaxyPanelAPI
{
    private $baseUrl;
    private $apiKey;
    private $apiSecret;

    public function __construct(array $params)
    {
        $this->baseUrl = 'http' . ($params['serverport'] == '443' ? 's' : '') . '://' .
                        $params['serverhostname'] . ':' . $params['serverport'] . '/api';
        $this->apiKey = $params['configoption3'];
        $this->apiSecret = $params['configoption4'];
    }

    private function makeRequest($endpoint, $method = 'GET', $data = null)
    {
        $url = $this->baseUrl . $endpoint;
        $timestamp = time();
        $signature = hash_hmac('sha256', $timestamp . $method . $endpoint, $this->apiSecret);

        $headers = array(
            'Content-Type: application/json',
            'X-API-Key: ' . $this->apiKey,
            'X-API-Timestamp: ' . $timestamp,
            'X-API-Signature: ' . $signature,
        );

        $ch = curl_init();
        curl_setopt($ch, CURLOPT_URL, $url);
        curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
        curl_setopt($ch, CURLOPT_HTTPHEADER, $headers);

        if ($method === 'POST') {
            curl_setopt($ch, CURLOPT_POST, true);
            if ($data) {
                curl_setopt($ch, CURLOPT_POSTFIELDS, json_encode($data));
            }
        } elseif ($method === 'PUT') {
            curl_setopt($ch, CURLOPT_CUSTOMREQUEST, 'PUT');
            if ($data) {
                curl_setopt($ch, CURLOPT_POSTFIELDS, json_encode($data));
            }
        } elseif ($method === 'DELETE') {
            curl_setopt($ch, CURLOPT_CUSTOMREQUEST, 'DELETE');
        }

        // SSL verification (disable in development)
        curl_setopt($ch, CURLOPT_SSL_VERIFYPEER, false);
        curl_setopt($ch, CURLOPT_SSL_VERIFYHOST, false);

        $response = curl_exec($ch);
        $httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
        $error = curl_error($ch);
        curl_close($ch);

        if ($error) {
            throw new Exception('API request failed: ' . $error);
        }

        $result = json_decode($response, true);

        if ($httpCode !== 200) {
            throw new Exception('API request failed with code ' . $httpCode . ': ' . ($result['message'] ?? 'Unknown error'));
        }

        return $result;
    }

    public function testConnection()
    {
        return $this->makeRequest('/health');
    }

    public function createAccount(array $data)
    {
        return $this->makeRequest('/whmcs/accounts', 'POST', $data);
    }

    public function suspendAccount($accountId)
    {
        return $this->makeRequest('/whmcs/accounts/' . $accountId . '/suspend', 'POST');
    }

    public function unsuspendAccount($accountId)
    {
        return $this->makeRequest('/whmcs/accounts/' . $accountId . '/unsuspend', 'POST');
    }

    public function terminateAccount($accountId)
    {
        return $this->makeRequest('/whmcs/accounts/' . $accountId . '/terminate', 'POST');
    }

    public function changePackage($accountId, array $data)
    {
        return $this->makeRequest('/whmcs/accounts/' . $accountId . '/package', 'PUT', $data);
    }

    public function getAccountStatus($accountId)
    {
        return $this->makeRequest('/whmcs/accounts/' . $accountId . '/status');
    }

    public function getUsageStats($accountId)
    {
        return $this->makeRequest('/whmcs/accounts/' . $accountId . '/usage');
    }

    public function generateLoginToken($accountId)
    {
        return $this->makeRequest('/whmcs/accounts/' . $accountId . '/login-token', 'POST');
    }

    public function generateAdminLoginToken()
    {
        return $this->makeRequest('/whmcs/admin/login-token', 'POST');
    }
}
?>

