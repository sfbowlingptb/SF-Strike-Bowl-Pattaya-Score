/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Team } from '../types/bowling';

export const DEFAULT_TEAMS: Team[] = [
  {
    id: 'team-1',
    name: 'Strike Kings Pattaya (ทีมชาย)',
    round: 1,
    lane: 1,
    isFamily: false,
    genderCategory: 'ชาย',
    players: [
      { id: 'p-1', name: 'สมชาย นักโยนสายฟ้า', gender: 'ชาย', games: [214, 235, 198] },
      { id: 'p-2', name: 'วิชัย พินกระจาย', gender: 'ชาย', games: [180, 195, 210] },
      { id: 'p-3', name: 'ธนากร สปีดบอล', gender: 'ชาย', games: [190, 205, 212] }
    ]
  },
  {
    id: 'team-2',
    name: 'Pattaya Queens (ทีมหญิง)',
    round: 1,
    lane: 2,
    isFamily: false,
    genderCategory: 'หญิง',
    players: [
      { id: 'p-4', name: 'ศิริพร สไตรค์เกิร์ล', gender: 'หญิง', games: [195, 224, 205] },
      { id: 'p-5', name: 'วาสนา พาวเวอร์โบว์ล', gender: 'หญิง', games: [185, 210, 220] },
      { id: 'p-6', name: 'สุดา ลูกพินบิน', gender: 'หญิง', games: [175, 188, 192] }
    ]
  },
  {
    id: 'team-3',
    name: 'ครอบครัวสุขสันต์ (Happy Family Bowl)',
    round: 1,
    lane: 3,
    isFamily: true,
    genderCategory: 'ทั่วไป',
    players: [
      { id: 'p-7', name: 'คุณพ่อ วิรัช', gender: 'ชาย', games: [188, 202, 195] },
      { id: 'p-8', name: 'คุณแม่ มณีรัตน์', gender: 'หญิง', games: [170, 185, 178] },
      { id: 'p-9', name: 'น้องภูมิ จูเนียร์', gender: 'ไม่ระบุ', games: [155, 168, 174] }
    ]
  },
  {
    id: 'team-4',
    name: 'Lucky Strikes Pattaya (ทีมทั่วไป)',
    round: 2,
    lane: 1,
    isFamily: false,
    genderCategory: 'ทั่วไป',
    players: [
      { id: 'p-10', name: 'ประสิทธิ์ สแปร์ชัวร์', gender: 'ชาย', games: [165, 170, 160] },
      { id: 'p-11', name: 'อนันต์ ควงสว่าน', gender: 'ชาย', games: [160, 172, 185] },
      { id: 'p-12', name: 'เจษฎา ลัคกี้บอล', gender: 'ไม่ระบุ', games: [145, 150, 158] }
    ]
  },
  {
    id: 'team-5',
    name: 'Pattaya Rising Stars',
    round: 2,
    lane: 2,
    isFamily: false,
    genderCategory: 'ทั่วไป',
    players: [
      { id: 'p-13', name: 'กิตติศักดิ์ พินลอย', gender: 'ชาย', games: [150, 162, 155] },
      { id: 'p-14', name: 'นันทนา สไมล์โบว์ล', gender: 'หญิง', games: [140, 155, 148] },
      { id: 'p-15', name: 'เอกราช มือใหม่ไฟแรง', gender: 'ไม่ระบุ', games: [135, 142, 138] }
    ]
  }
];
