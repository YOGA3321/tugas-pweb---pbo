<?php

namespace App\Filters;

use CodeIgniter\Filters\FilterInterface;
use CodeIgniter\HTTP\RequestInterface;
use CodeIgniter\HTTP\ResponseInterface;

/**
 * Filter RBAC untuk memvalidasi sesi login dan hak akses role.
 */
class RoleFilter implements FilterInterface
{
    public function before(RequestInterface $request, $arguments = null)
    {
        $session = session();

        if (! $session->get('user_id')) {
            return redirect()->to('/login')->with('error', 'Silakan login terlebih dahulu untuk mengakses halaman tersebut.');
        }

        if (! empty($arguments)) {
            $userRole = (string) $session->get('role_name');
            if (! in_array($userRole, $arguments, true)) {
                return redirect()->to('/')->with('error', 'Akses ditolak: peran (' . $userRole . ') tidak memiliki izin ke modul tersebut.');
            }
        }

        return null;
    }

    public function after(RequestInterface $request, ResponseInterface $response, $arguments = null)
    {
        return null;
    }
}
