
import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { UserPlus, Trash2, Key, User as UserIcon, AlertCircle, CheckCircle2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { User } from '../types';
import { auth } from '@/lib/firebase';
import { signInWithEmailAndPassword } from 'firebase/auth';
import { findUserByNameAndPass } from '@/lib/db';

const getFriendlyError = (code: string) => {
  const domain = window.location.hostname;
  switch (code) {
    case 'auth/invalid-email': return 'Enter a valid email address.';
    case 'auth/user-not-found': return 'No account found for that email.';
    case 'auth/wrong-password': return 'Incorrect passcode or password.';
    case 'auth/email-already-in-use': return 'That email is already registered.';
    case 'auth/weak-password': return 'Passcode is too weak.';
    case 'auth/invalid-credential': return 'Invalid credentials.';
    case 'auth/operation-not-allowed': return 'Email sign-in is not enabled in Firebase.';
    case 'auth/network-request-failed':
      return `Network request failed. Check your connection or add "${domain}" to Firebase Authorized Domains.`;
    case 'unavailable':
      return 'Database is offline. Check your connection or Firebase configuration.';
    case 'permission-denied':
      return 'Permission denied by Firestore security rules.';
    default: return `Sign-in failed (${code}). Try again.`;
  }
};

export const LoginScreen = ({ onUserLogin }: { onUserLogin: (user: User) => void }) => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [pass, setPass] = useState('');
  const [adminPass, setAdminPass] = useState('');
  const [error, setError] = useState('');
  const [isAdminMode, setIsAdminMode] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const handleLogin = async () => {
    setError('');
    setIsLoading(true);
    try {
      if (isAdminMode) {
        if (!email || !adminPass) {
          setError('Email and admin passcode are required.');
          setIsLoading(false);
          return;
        }
        await signInWithEmailAndPassword(auth, email, adminPass);
      } else {
        if (!name || !pass) {
          setError('Username and passcode are required.');
          setIsLoading(false);
          return;
        }
        const user = await findUserByNameAndPass(name, pass);
        if (user) {
          onUserLogin(user);
        } else {
          setError('Invalid username or passcode.');
        }
      }
    } catch (e: any) {
      setError(getFriendlyError(e.code));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-dvh bg-[#fdf2f5] p-4 sm:p-6">
      <div className="bg-white p-6 sm:p-8 rounded-3xl shadow-soft border border-[#f0cbd6] max-w-sm w-full space-y-6">
        <div className="text-center space-y-2">
            <h1 className="text-3xl font-heading font-extrabold text-[#b83254]">{isAdminMode ? 'Admin login' : 'Sign in'}</h1>
            <p className="text-[#5a3a42] text-sm font-medium">{isAdminMode ? 'Manage accounts and sequences.' : 'Welcome back, cupcake! 🧁'}</p>
        </div>

        {error && (
            <motion.div 
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                role="alert"
                className="bg-[#fff0f3] border border-[#e8a5b5] p-3 rounded-2xl flex items-center gap-3 text-[#9e1c3b] text-sm font-bold"
            >
                <AlertCircle className="w-5 h-5 flex-shrink-0" aria-hidden="true" />
                {error}
            </motion.div>
        )}

        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            handleLogin();
          }}
        >
          {isAdminMode ? (
            <>
              <div className="space-y-1.5">
                <label htmlFor="admin-email" className="block text-sm font-semibold text-[#4a2e35]">Admin email</label>
                <Input id="admin-email" type="email" name="email" autoComplete="email" spellCheck={false} placeholder="you@example.com" value={email} onChange={e => setEmail(e.target.value)} className="rounded-2xl h-12" />
              </div>
              <div className="space-y-1.5">
                <label htmlFor="admin-passcode" className="block text-sm font-semibold text-[#4a2e35]">Admin passcode</label>
                <Input id="admin-passcode" type="password" name="password" autoComplete="current-password" placeholder="Enter your passcode" value={adminPass} onChange={e => setAdminPass(e.target.value)} className="rounded-2xl h-12" />
              </div>
            </>
          ) : (
            <>
              <div className="space-y-1.5">
                <label htmlFor="login-username" className="block text-sm font-semibold text-[#4a2e35]">Username</label>
                <Input id="login-username" name="username" autoComplete="username" spellCheck={false} placeholder="Enter your username" value={name} onChange={e => setName(e.target.value)} className="rounded-2xl h-12" />
              </div>
              <div className="space-y-1.5">
                <label htmlFor="login-passcode" className="block text-sm font-semibold text-[#4a2e35]">Passcode</label>
                <Input id="login-passcode" type="password" name="passcode" autoComplete="current-password" placeholder="Enter your passcode" value={pass} onChange={e => setPass(e.target.value)} className="rounded-2xl h-12" />
              </div>
            </>
          )}
          
          <Button
            type="submit"
            className="w-full rounded-2xl h-12 font-bold text-lg shadow-premium text-white bg-gradient-to-r from-[#b83254] to-[#cc3b60] hover:from-[#a32848] hover:to-[#b83254] border-none transition-[filter,transform,background-color] duration-200"
            disabled={isLoading}
          >
            {isLoading ? 'Signing in… ✨' : (isAdminMode ? 'Admin Login 🎀' : 'Sign in 💖')}
          </Button>

          <button
            type="button"
            className="w-full text-center text-[#a82d4d] text-sm font-bold hover:text-[#86213c] underline underline-offset-4 transition-colors pt-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c23055] rounded-lg"
            onClick={() => {
              setIsAdminMode(!isAdminMode);
              setError('');
            }}
          >
            {isAdminMode ? 'Back to user login' : 'Admin login'}
          </button>
        </form>
      </div>
    </div>
  );
};

export const AdminPanel = ({ users, onCreateUser, onEnterBuilder, onDeleteUser }: { users: User[], onCreateUser: (n: string, p: string) => void, onEnterBuilder: (u: User) => void, onDeleteUser: (id: string) => void }) => {
  const [name, setName] = useState('');
  const [pass, setPass] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [userToDelete, setUserToDelete] = useState<User | null>(null);
  const [userToManage, setUserToManage] = useState<User | null>(null);
  const [managePass, setManagePass] = useState('');
  const [manageError, setManageError] = useState('');
  const [revealedPasswords, setRevealedPasswords] = useState<Record<string, boolean>>({});

  const closeManageModal = () => {
    setUserToManage(null);
    setManagePass('');
    setManageError('');
  };

  const handleConfirmManage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!userToManage) return;
    if (managePass === userToManage.passcode) {
      const target = userToManage;
      closeManageModal();
      onEnterBuilder(target);
    } else {
      setManageError("Incorrect passcode.");
    }
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    const trimmedName = name.trim();
    const trimmedPass = pass.trim();

    // 1. Block Empty
    if (!trimmedName || !trimmedPass) {
      setError("Enter a username and passcode.");
      return;
    }

    // 2. Min Length
    if (trimmedName.length < 2) {
      setError("Username must be at least 2 characters.");
      return;
    }
    if (trimmedPass.length < 4) {
      setError("Passcode must be at least 4 characters.");
      return;
    }

    // 3. Duplicate Check
    const exists = users.some(u => u.name.toLowerCase() === trimmedName.toLowerCase());
    if (exists) {
      setError("A user with that name already exists.");
      return;
    }

    // 4. Create
    onCreateUser(trimmedName, trimmedPass);
    setSuccess("User created.");
    setName('');
    setPass('');
    
    // Clear success after a delay
    setTimeout(() => setSuccess(''), 3000);
  };

  const confirmDelete = () => {
    if (userToDelete) {
      onDeleteUser(userToDelete.id);
      setUserToDelete(null);
      setSuccess(`Deleted "${userToDelete.name}".`);
      setTimeout(() => setSuccess(''), 3000);
    }
  };

  return (
    <div className="p-4 md:p-6 space-y-6 max-w-4xl mx-auto">
      {/* Manage Confirmation Modal */}
      <AnimatePresence>
        {userToManage && (
          <div className="fixed inset-0 z-[6000] w-screen h-screen">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={closeManageModal}
              className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            />
            <div className="relative w-full h-full flex items-center justify-center overflow-y-auto p-4">
              <motion.form
                onSubmit={handleConfirmManage}
                initial={{ scale: 0.9, opacity: 0, y: 20 }}
                animate={{ scale: 1, opacity: 1, y: 0 }}
                exit={{ scale: 0.9, opacity: 0, y: 20 }}
                className="relative bg-white p-8 rounded-[32px] shadow-premium max-w-sm w-full space-y-6 border border-white/50"
              >
                <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto">
                  <Key className="w-8 h-8 text-primary" />
                </div>

                <div className="space-y-1 text-center">
                  <h3 className="text-2xl font-heading font-extrabold text-[#b83254]">
                    Enter &ldquo;{userToManage.name}&rdquo; Passcode
                  </h3>
                  <p className="text-muted-foreground text-sm">
                    Enter this account&apos;s passcode to open the builder.
                  </p>
                </div>

                <Input
                  type="password"
                  autoFocus
                  placeholder="Passcode"
                  value={managePass}
                  onChange={e => {
                    setManagePass(e.target.value);
                    if (manageError) setManageError('');
                  }}
                  className="rounded-full h-12 text-center"
                />

                {manageError && (
                  <p className="text-accent text-xs font-bold text-center">{manageError}</p>
                )}

                <div className="flex gap-3">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={closeManageModal}
                    className="flex-1 rounded-full h-12 font-bold"
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    className="flex-1 rounded-full h-12 font-bold bg-premium-gradient"
                  >
                    Open builder
                  </Button>
                </div>
              </motion.form>
            </div>
          </div>
        )}
      </AnimatePresence>

      {/* Delete Confirmation Modal */}
      <AnimatePresence>
        {userToDelete && (
          <div className="fixed inset-0 z-[6000] w-screen h-screen">
            <motion.div 
              initial={{ opacity: 0 }} 
              animate={{ opacity: 1 }} 
              exit={{ opacity: 0 }} 
              onClick={() => setUserToDelete(null)}
              className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            />
            <div className="relative w-full h-full flex items-center justify-center overflow-y-auto p-4">
              <motion.div 
                initial={{ scale: 0.9, opacity: 0, y: 20 }}
                animate={{ scale: 1, opacity: 1, y: 0 }}
                exit={{ scale: 0.9, opacity: 0, y: 20 }}
                className="relative bg-white p-8 rounded-[32px] shadow-premium max-w-sm w-full text-center space-y-6 border border-white/50"
              >
              <div className="w-20 h-20 bg-accent/10 rounded-full flex items-center justify-center mx-auto">
                <Trash2 className="w-10 h-10 text-accent" />
              </div>
              <div className="space-y-2">
                <h3 className="text-2xl font-heading font-extrabold text-[#b83254]">Delete User?</h3>
                <p className="text-muted-foreground font-medium">
                  This will permanently remove <span className="text-accent font-bold">"{userToDelete.name}"</span> and all their created content. This action cannot be undone.
                </p>
              </div>
              <div className="flex gap-3">
                <Button 
                  variant="outline" 
                  onClick={() => setUserToDelete(null)}
                  className="flex-1 rounded-full h-12 font-bold"
                >
                  Cancel
                </Button>
                <Button 
                  onClick={confirmDelete}
                  className="flex-1 rounded-full h-12 font-bold bg-red-500 hover:bg-red-600 text-white flex items-center justify-center gap-2"
                >
                  <Trash2 className="w-4 h-4" />
                  Delete
                </Button>
              </div>
            </motion.div>
          </div>
        </div>
        )}
      </AnimatePresence>
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-heading font-extrabold text-gradient">Admin Dashboard</h1>
      </div>

      <div className="max-w-sm mx-auto w-full">
        <Card className="scrapbook-card border-none shadow-premium overflow-hidden">
          <CardHeader className="bg-premium-gradient text-white pb-3 pt-5 px-5">
            <CardTitle className="flex items-center gap-2 text-xl">
              <UserPlus className="w-5 h-5" />
              Create New Cutie
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4">
            <form onSubmit={handleCreate} className="space-y-3">
              <div className="grid grid-cols-1 gap-3">
                <div className="space-y-1.5">
                  <div className="relative">
                    <UserIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <Input 
                      placeholder="New Username" 
                      value={name} 
                      onChange={e => setName(e.target.value)}
                      className={cn("pl-10", error && !name.trim() && "border-accent")}
                    />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <div className="relative">
                    <Key className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <Input 
                      placeholder="New Passcode" 
                      value={pass} 
                      onChange={e => setPass(e.target.value)}
                      className={cn("pl-10", error && !pass.trim() && "border-accent")}
                    />
                  </div>
                </div>
              </div>

              {error && (
                <motion.div 
                  initial={{ opacity: 0, y: -5 }} 
                  animate={{ opacity: 1, y: 0 }} 
                  className="bg-accent/10 border border-accent/20 p-2 rounded-xl flex items-center gap-2 text-accent text-[11px] font-bold"
                >
                  <AlertCircle className="w-3.5 h-3.5" />
                  {error}
                </motion.div>
              )}

              {success && (
                <motion.div 
                  initial={{ opacity: 0, y: -5 }} 
                  animate={{ opacity: 1, y: 0 }} 
                  className="bg-highlight/10 border border-highlight/20 p-2 rounded-xl flex items-center gap-2 text-highlight text-[11px] font-bold"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  {success}
                </motion.div>
              )}

              <Button 
                type="submit" 
                className="pill-button w-full bg-premium-gradient font-bold h-10 text-sm"
                disabled={!name.trim() || !pass.trim()}
              >
                Add user
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>

      <div className="space-y-4">
        <h2 className="text-xl font-bold px-2 flex items-center gap-2">
          Registered Users <span className="text-xs bg-primary/20 text-accent px-2 py-0.5 rounded-full">{users.length}</span>
        </h2>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {users.length === 0 ? (
            <p className="col-span-full text-center py-10 opacity-50 italic">No users yet.</p>
          ) : (
            users.map(u => (
              <Card key={u.id} className="scrapbook-card p-4 flex justify-between items-center group transition-colors hover:bg-secondary/5 border-white/50">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 shrink-0 rounded-full bg-premium-gradient flex items-center justify-center text-white font-bold" aria-hidden="true">
                    {u.name.charAt(0).toUpperCase()}
                  </div>
                  <div className="flex flex-col min-w-0">
                    <span className="font-bold text-lg truncate">{u.name}</span>
                    <button
                      type="button"
                      aria-label={revealedPasswords[u.id] ? `Hide passcode for ${u.name}` : `Show passcode for ${u.name}`}
                      className="text-left text-[10px] uppercase tracking-wider text-muted-foreground font-bold cursor-pointer hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded"
                      onClick={() => setRevealedPasswords(prev => ({ ...prev, [u.id]: !prev[u.id] }))}
                    >
                      Pass: {revealedPasswords[u.id] ? u.passcode : '••••••••'}
                    </button>
                  </div>
                </div>
                <div className="flex gap-2 shrink-0">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setUserToManage(u);
                      setManagePass('');
                      setManageError('');
                    }}
                    className="rounded-full font-bold text-xs h-9 hover:bg-primary/20"
                  >
                    Manage
                  </Button>
                  <Button 
                    size="sm" 
                    variant="ghost" 
                    aria-label={`Delete ${u.name}`}
                    onClick={() => setUserToDelete(u)}
                    className="rounded-full w-9 h-9 p-0 text-muted-foreground hover:text-accent"
                  >
                    <Trash2 className="w-4 h-4" aria-hidden="true" />
                  </Button>
                </div>
              </Card>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

