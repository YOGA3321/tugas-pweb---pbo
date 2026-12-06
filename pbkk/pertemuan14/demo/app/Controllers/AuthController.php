<?php

namespace App\Controllers;

use App\Models\ActivityLogModel;
use App\Models\RoleModel;
use App\Models\UserModel;

class AuthController extends BaseController
{
    public function loginForm()
    {
        if (session('user_id')) {
            return $this->redirectByRole((string) session('role_name'));
        }

        return view('auth/login', ['title' => 'Masuk ke TIKETIN']);
    }

    public function attemptLogin()
    {
        $email    = trim((string) $this->request->getPost('email'));
        $password = (string) $this->request->getPost('password');

        $user = (new UserModel())->findByEmailWithRole($email);

        if (! $user || ! password_verify($password, $user['password'])) {
            return redirect()->back()->withInput()->with('error', 'Email atau kata sandi salah.');
        }

        if ($user['status'] !== 'Active') {
            return redirect()->back()->withInput()->with('error', 'Akun Anda sedang berstatus ' . $user['status'] . '.');
        }

        session()->set([
            'user_id'   => (int) $user['id'],
            'user_name' => $user['name'],
            'user_email'=> $user['email'],
            'role_id'   => (int) $user['role_id'],
            'role_name' => $user['role_name'],
        ]);

        ActivityLogModel::record((int) $user['id'], 'auth.login', 'Login sebagai ' . $user['role_name']);

        return $this->redirectByRole($user['role_name']);
    }

    public function registerForm()
    {
        if (session('user_id')) {
            return redirect()->to('/');
        }

        return view('auth/register', ['title' => 'Daftar Akun TIKETIN']);
    }

    public function register()
    {
        $rules = [
            'name'     => 'required|min_length[3]|max_length[120]',
            'email'    => 'required|valid_email|is_unique[users.email]',
            'phone'    => 'permit_empty|max_length[30]',
            'password' => 'required|min_length[6]',
        ];

        if (! $this->validate($rules)) {
            return redirect()->back()->withInput()->with('error', implode(' ', $this->validator->getErrors()));
        }

        $customerRole = (new RoleModel())->where('role_name', 'customer')->first();
        $roleId       = $customerRole ? (int) $customerRole['id'] : 4;

        $userModel = new UserModel();
        $userId    = $userModel->insert([
            'role_id'  => $roleId,
            'name'     => trim((string) $this->request->getPost('name')),
            'email'    => trim((string) $this->request->getPost('email')),
            'phone'    => trim((string) $this->request->getPost('phone')),
            'password' => password_hash((string) $this->request->getPost('password'), PASSWORD_BCRYPT),
            'status'   => 'Active',
        ]);

        session()->set([
            'user_id'    => (int) $userId,
            'user_name'  => trim((string) $this->request->getPost('name')),
            'user_email' => trim((string) $this->request->getPost('email')),
            'role_id'    => $roleId,
            'role_name'  => 'customer',
        ]);

        ActivityLogModel::record((int) $userId, 'auth.register', 'Registrasi akun customer baru');

        return redirect()->to('/')->with('success', 'Registrasi berhasil! Selamat datang di TIKETIN.');
    }

    public function logout()
    {
        session()->destroy();
        return redirect()->to('/login')->with('success', 'Anda telah keluar dari sistem.');
    }

    private function redirectByRole(string $roleName)
    {
        return match ($roleName) {
            'admin', 'organizer' => redirect()->to('/admin/dashboard'),
            'officer'            => redirect()->to('/officer/checkin'),
            default              => redirect()->to('/'),
        };
    }
}
