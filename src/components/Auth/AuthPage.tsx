import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import LoginForm from './LoginForm';
import SignupForm from './SignupForm';
import { Globe, Heart, Users, Shield, MessageSquare } from 'lucide-react';

const AuthPage: React.FC = () => {
  const [isLogin, setIsLogin] = useState(true);
  const [isOfficer, setIsOfficer] = useState(false);

  const toggleMode = () => setIsLogin(!isLogin);
  const toggleUserType = () => setIsOfficer(!isOfficer);

  const features = [
    {
      icon: MessageSquare,
      title: "Voice Your Concerns",
      description: "Submit complaints about government services with ease"
    },
    {
      icon: Users,
      title: "Direct Communication",
      description: "Chat directly with government officers handling your case"
    },
    {
      icon: Shield,
      title: "Transparent Process",
      description: "Track your complaint status in real-time with full transparency"
    }
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-green-50">
      {/* Background Pattern */}
      <div className="absolute inset-0 bg-grid-gray-100/25 bg-[size:20px_20px] opacity-20"></div>
      
      <div className="relative min-h-screen flex">
        {/* Left Panel - Features */}
        <div className="hidden lg:flex lg:w-1/2 flex-col justify-center items-center p-12 bg-gradient-to-br from-blue-600 to-blue-800 text-white relative overflow-hidden">
          <div className="absolute inset-0 bg-black/10"></div>
          <div className="relative z-10 max-w-lg">
            <motion.div
              initial={{ opacity: 0, x: -50 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.8 }}
            >
              <div className="flex items-center space-x-3 mb-8">
                <Globe className="w-12 h-12" />
                <div>
                  <h1 className="text-3xl font-bold">GrievanceHub</h1>
                  <p className="text-blue-200">Building Better Governance</p>
                </div>
              </div>

              <h2 className="text-4xl font-bold mb-6 leading-tight">
                Empowering Citizens,<br />
                <span className="text-green-300">Strengthening Democracy</span>
              </h2>

              <p className="text-xl text-blue-100 mb-12 leading-relaxed">
                A transparent platform connecting citizens with government services for efficient grievance redressal and accountability.
              </p>

              <div className="space-y-8">
                {features.map((feature, index) => (
                  <motion.div
                    key={feature.title}
                    initial={{ opacity: 0, x: -30 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.5, delay: 0.2 + index * 0.1 }}
                    className="flex items-start space-x-4"
                  >
                    <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center backdrop-blur-sm">
                      <feature.icon className="w-6 h-6" />
                    </div>
                    <div>
                      <h3 className="text-lg font-semibold mb-2">{feature.title}</h3>
                      <p className="text-blue-200">{feature.description}</p>
                    </div>
                  </motion.div>
                ))}
              </div>

              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.8, duration: 0.5 }}
                className="mt-12 p-4 bg-white/10 rounded-xl backdrop-blur-sm border border-white/20"
              >
                <div className="flex items-center space-x-2 mb-2">
                  <Heart className="w-5 h-5 text-red-300" />
                  <span className="font-semibold">SDG 16 Aligned</span>
                </div>
                <p className="text-sm text-blue-200">
                  Supporting Peace, Justice and Strong Institutions through digital governance
                </p>
              </motion.div>
            </motion.div>
          </div>

          {/* Floating Elements */}
          <motion.div
            animate={{ 
              y: [-10, 10, -10],
              rotate: [0, 5, 0]
            }}
            transition={{ 
              duration: 4, 
              repeat: Infinity, 
              ease: "easeInOut" 
            }}
            className="absolute top-20 right-20 w-20 h-20 bg-white/10 rounded-full backdrop-blur-sm"
          />
          <motion.div
            animate={{ 
              y: [10, -15, 10],
              rotate: [0, -5, 0]
            }}
            transition={{ 
              duration: 5, 
              repeat: Infinity, 
              ease: "easeInOut",
              delay: 1
            }}
            className="absolute bottom-32 right-32 w-16 h-16 bg-green-300/20 rounded-full backdrop-blur-sm"
          />
        </div>

        {/* Right Panel - Auth Forms */}
        <div className="w-full lg:w-1/2 flex items-center justify-center p-8">
          <div className="w-full max-w-md">
            <AnimatePresence mode="wait">
              {isLogin ? (
                <motion.div
                  key="login"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  transition={{ duration: 0.3 }}
                >
                  <LoginForm 
                    onToggleMode={toggleMode}
                    onToggleUserType={toggleUserType}
                    isOfficer={isOfficer}
                  />
                </motion.div>
              ) : (
                <motion.div
                  key="signup"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  transition={{ duration: 0.3 }}
                >
                  <SignupForm 
                    onToggleMode={toggleMode}
                    onToggleUserType={toggleUserType}
                    isOfficer={isOfficer}
                  />
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AuthPage;