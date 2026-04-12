"use client";

import React from "react";
import { motion } from "framer-motion";
import { Crown, Users, User, MoreVertical, Play, Pause, SkipForward, Navigation } from "lucide-react";

/**
 * UserList Component - Based on Beatsync design
 * Combines: User list + Permission settings
 * Props:
 * - users: Array of { clientId, username, isAdmin, rtt, location }
 * - currentUserId: string
 * - isHost: boolean
 * - roomPermissions: { playControl, seekControl, skipControl }
 * - onUpdatePermission: (control, value) => void
 * - onSetAdmin: (clientId, isAdmin) => void
 */

export const UserList = ({
  users = [],
  currentUserId,
  isHost = false,
  roomPermissions = { playControl: 'admin', seekControl: 'admin', skipControl: 'admin' },
  onUpdatePermission,
  onSetAdmin
}) => {
  const getUserDisplayName = (username) => {
    return username?.split('-').map(p => p[0]).join('').slice(0, 2).toUpperCase() || '?';
  };

  const getStatusColor = (rtt) => {
    if (rtt === undefined || rtt === null) return 'bg-gray-500';
    if (rtt < 30) return 'bg-green-500';
    if (rtt < 100) return 'bg-yellow-500';
    return 'bg-red-500';
  };

  return (
    <div className="h-full flex flex-col">
      {/* Header with Count */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-white/10">
        <div className="flex items-center gap-2 text-white/60">
          <Users className="h-4 w-4" />
          <h2 className="text-xs font-medium uppercase tracking-wider">Connected Users</h2>
        </div>
        <span className="px-2 py-1 bg-white/10 rounded-md text-xs text-white/60 font-medium">
          {users.length}
        </span>
      </div>

      {/* Permission Toggle - Host Only */}
      {isHost && (
        <div className="px-4 py-3 border-b border-white/10 bg-[#0a0a0c]">
          <p className="text-[10px] uppercase tracking-wider text-white/40 mb-2 flex items-center gap-1.5">
            <Play className="h-3 w-3" />
            Playback Permissions
          </p>
          <div className="flex bg-[#1a1a1e] rounded-lg p-1 border border-white/5">
            <button
              onClick={() => onUpdatePermission?.('playControl', 'everyone')}
              className={`flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded-md text-[11px] font-medium transition-all ${
                roomPermissions.playControl === 'everyone'
                  ? 'bg-[#1ed760] text-black'
                  : 'text-white/60 hover:text-white'
              }`}
            >
              <Users className="h-3 w-3" />
              Everyone
            </button>
            <button
              onClick={() => onUpdatePermission?.('playControl', 'admin')}
              className={`flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded-md text-[11px] font-medium transition-all ${
                roomPermissions.playControl === 'admin'
                  ? 'bg-[#1ed760] text-black'
                  : 'text-white/60 hover:text-white'
              }`}
            >
              <Crown className="h-3 w-3" />
              Admins
            </button>
          </div>
          <p className="text-[9px] text-white/30 mt-1.5">
            Pause is always allowed for everyone
          </p>
        </div>
      )}

      {/* Users List */}
      <div className="flex-1 overflow-y-auto p-3 space-y-1">
        {users.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-white/30">
            <Users className="h-8 w-8 mb-2 opacity-50" />
            <p className="text-xs">No users connected</p>
          </div>
        ) : (
          users.map((user, idx) => {
            const isCurrentUser = user.clientId === currentUserId;
            const isAdmin = user.isAdmin;
            const statusColor = getStatusColor(user.rtt);

            return (
              <motion.div
                key={user.clientId}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: idx * 0.03 }}
                className={`flex items-center gap-3 p-2.5 rounded-lg transition-all ${
                  isCurrentUser
                    ? 'bg-[#1ed760]/10 border border-[#1ed760]/20'
                    : isAdmin
                    ? 'bg-yellow-500/5 border border-yellow-500/10'
                    : 'bg-[#1a1a1e] border border-white/5 hover:border-white/10'
                }`}
              >
                {/* Avatar with Status */}
                <div className="relative shrink-0">
                  <div
                    className={`h-9 w-9 rounded-full flex items-center justify-center text-xs font-bold ${
                      isAdmin
                        ? 'bg-gradient-to-br from-yellow-500 to-yellow-600 text-black'
                        : isCurrentUser
                        ? 'bg-[#1ed760] text-black'
                        : 'bg-gradient-to-br from-white/30 to-white/10 text-white'
                    }`}
                  >
                    {getUserDisplayName(user.username)}
                  </div>
                  {/* Status dot */}
                  <span
                    className={`absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full border-2 border-[#0c0c0e] ${statusColor}`}
                  />
                  {/* Admin crown */}
                  {isAdmin && (
                    <div className="absolute -top-1 -right-1 bg-yellow-500 rounded-full p-0.5">
                      <Crown className="h-2 w-2 text-yellow-900" />
                    </div>
                  )}
                </div>

                {/* User Info */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`text-sm font-medium truncate ${
                        isAdmin ? 'text-yellow-400' : isCurrentUser ? 'text-[#1ed760]' : 'text-white'
                      }`}
                    >
                      {user.username}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-[10px] text-white/40">
                    {isAdmin ? (
                      <span className="text-yellow-400/70">Host</span>
                    ) : (
                      <span>Guest</span>
                    )}
                    {user.rtt !== undefined && (
                      <span>• {Math.round(user.rtt)}ms</span>
                    )}
                  </div>
                </div>

                {/* Badge */}
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${
                    isCurrentUser
                      ? 'bg-[#1ed760] text-black'
                      : isAdmin
                      ? 'bg-yellow-500/20 text-yellow-400 border border-yellow-500/30'
                      : 'bg-white/10 text-white/60 border border-white/10'
                  }`}
                >
                  {isCurrentUser ? 'You' : isAdmin ? 'Admin' : 'Guest'}
                </span>

                {/* Admin Actions Dropdown */}
                {isHost && !isCurrentUser && onSetAdmin && (
                  <div className="relative group">
                    <button className="p-1.5 rounded-md hover:bg-white/10 transition-colors">
                      <MoreVertical className="h-3.5 w-3.5 text-white/50" />
                    </button>
                    <div className="absolute right-0 top-full mt-1 w-40 bg-[#1a1a1e] border border-white/10 rounded-lg shadow-xl opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all z-50">
                      <button
                        onClick={() => onSetAdmin(user.clientId, !isAdmin)}
                        className="w-full flex items-center gap-2 px-3 py-2 text-xs text-white/80 hover:bg-white/5 rounded-lg transition-colors"
                      >
                        <Crown
                          className={`h-3 w-3 ${isAdmin ? 'text-red-400' : 'text-green-400'}`}
                        />
                        {isAdmin ? 'Remove Admin' : 'Make Admin'}
                      </button>
                    </div>
                  </div>
                )}
              </motion.div>
            );
          })
        )}
      </div>

      {/* Permission Summary */}
      {isHost && (
        <div className="px-4 py-3 border-t border-white/10 bg-[#0a0a0c]">
          <div className="flex items-center justify-between text-[10px] text-white/40">
            <span className="flex items-center gap-1">
              <Play className="h-3 w-3" />
              Play: {roomPermissions.playControl === 'admin' ? 'Admins' : 'Everyone'}
            </span>
            <span className="flex items-center gap-1">
              <SkipForward className="h-3 w-3" />
              Skip: {roomPermissions.skipControl === 'admin' ? 'Admins' : 'Everyone'}
            </span>
          </div>
        </div>
      )}
    </div>
  );
};

export default UserList;
