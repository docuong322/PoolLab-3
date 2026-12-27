/* Everything that can be owned: cues, tables and arenas. The first entry of each
   list belongs to every player. Names of makers and events stand only here, so
   they can be changed in one place. */
(part => { (globalThis.Parts ||= []).push(part); part(); })(() => {
  'use strict';
  /* Cues. tip: diameter in mm, as published by the makers. force and spin scale the
     blow. slip: how far a miscue on the red rim throws the ball; measured squirt of
     the REVO is about half that of a plain maple shaft. */
  const maple = {shaft: '#dcb77c', fibre: '#b88a4c', ferrule: '#f6f2e6'}, carbon = {shaft: '#101114', fibre: '#24262b', ferrule: '#1a1b1f'};
  const cues = {
    play: {
      ngocmy: {name: 'Ngọc Mỹ', type: 'Cơ mộc', price: 0, tip: '13', force: 1, spin: 1, slip: 1,
        info: 'Gỗ phong Bắc Mỹ, khoảng 530 g. Cây cơ quen thuộc của các câu lạc bộ Việt Nam.',
        look: {...maple, joint: '#cfd2d6', wood: ['#54140f', '#3b0d0b', '#260706'], grain: '#a8442c44', points: ['#f3e3b4', '#e0b23f', '#3f86b4'], ring: '#e9e6dc', wrap: 'linen'}},
      // PoolLab's own workshop: the house cue, and lines nobody else makes (figures: motif.js).
      club: {name: 'PoolLab Club', type: 'Cơ câu lạc bộ PoolLab', price: 0, tip: '12,8', force: 1.01, spin: 1.01, slip: .9, own: 1,
        info: 'Cơ của câu lạc bộ: gỗ mun, bốn mũi lông vàng, dấu bi 8 đội vương miện trên chuôi.',
        look: {...maple, joint: '#d9b04a', wood: ['#1b1712', '#110e0b', '#080605'], grain: '#c98a4a2a', points: ['#e8c25a', '#f7efd8', '#8c1218'], ring: '#e3b850', wrap: 'linen'}},
      longvan: {name: 'PoolLab Long Vân', type: 'Cơ độc quyền PoolLab', price: 3600, tip: '12,4', force: 1.04, spin: 1.05, slip: .56, own: 1, face: 5.1,
        info: 'Rồng vàng cuộn quanh thân cơ, đuổi ngọc giữa mây. Sơn mài xanh đêm, ngọn cacbon.',
        look: {...carbon, joint: '#d9b04a', wood: ['#10264a', '#0a1833', '#050c1c'], grain: '#4f7fc022', points: ['#e8c25a', '#c8321e'], ring: '#e3b850', wrap: 'none'}},
      phuong: {name: 'PoolLab Phượng Hoàng', type: 'Cơ độc quyền PoolLab', price: 3600, tip: '12', force: 1.02, spin: 1.08, slip: .56, own: 1, face: 3.7,
        info: 'Phượng xòe cánh ôm thân cơ, năm lông đuôi mắt công chạy tới chuôi. Sơn mài đỏ sẫm, ngọn cacbon nhỏ.',
        look: {...carbon, joint: '#d9b04a', wood: ['#4a0a16', '#300610', '#170307'], grain: '#ff8a6a22', points: ['#f0b83e', '#12858c'], ring: '#f0c558', wrap: 'none'}},
      dongson: {name: 'PoolLab Đông Sơn', type: 'Cơ độc quyền PoolLab', price: 2400, tip: '12,75', force: 1.03, spin: 1.02, slip: .7, own: 1,
        info: 'Hoa văn trống đồng: mặt trời 14 cánh, chim Lạc, vòng tròn tiếp tuyến, răng cưa. Ngọn phong ghép.',
        look: {...maple, joint: '#b98434', wood: ['#1c2620', '#121a16', '#080d0b'], grain: '#5fa77a22', points: ['#e2b566', '#3f7f66'], ring: '#e2b566', wrap: 'none'}},
      sen: {name: 'PoolLab Sen Xà Cừ', type: 'Cơ độc quyền PoolLab', price: 2800, tip: '12,2', force: 1.0, spin: 1.08, slip: .62, own: 1,
        info: 'Hoa sen khảm xà cừ trên sơn mài đen, rắc vỏ trứng và bụi vàng. Ngọn mảnh, êm tay.',
        look: {...maple, joint: '#d9dde2', wood: ['#17100f', '#0e0909', '#060404'], grain: '#ffffff10', points: ['#f3e3ea', '#c99a3a'], ring: '#e6cf94', wrap: 'none'}},
      vumon: {name: 'PoolLab Vũ Môn', type: 'Cơ độc quyền PoolLab', price: 2800, tip: '12,5', force: 1.03, spin: 1.04, slip: .62, own: 1,
        info: 'Đàn cá chép ngược sóng, vượt Vũ Môn. Mép sóng viền bạc, ngọn cacbon.',
        look: {...carbon, joint: '#d9dde2', wood: ['#0d2f5c', '#0a2348', '#061226'], grain: '#7fb1dc22', points: ['#e2501e', '#eef2f6'], ring: '#dfe5ec', wrap: 'none'}},
      neon: {name: 'PoolLab Neon', type: 'Cơ độc quyền PoolLab', price: 2000, tip: '12,4', force: 1.05, spin: 1.02, slip: .58, own: 1,
        info: 'Đường mạch sáng chạy trên vỏ cacbon dệt. Cứng, bi đi thẳng.',
        look: {...carbon, joint: '#0d0d10', wood: ['#1a1c22', '#111318', '#08090c'], grain: '#22e6ff18', points: ['#22e6ff', '#ff3fb4'], ring: '#22e6ff', wrap: 'none'}},
      fury: {name: 'Fury', type: 'Cơ mộc', price: 250, tip: '12,75', force: 1.0, spin: 1.01, slip: 0.92,
        info: 'Dễ mua, dễ làm quen. Cây cơ cá nhân đầu tiên của nhiều người.',
        look: {...maple, joint: '#b9bdc4', wood: ['#23262e', '#181a20', '#0d0e12'], grain: '#ffffff0e', points: ['#c8ccd2', '#2f6fb3'], ring: '#c8ccd2', wrap: 'linen'}},
      peri: {name: 'Peri', type: 'Cơ mộc', price: 450, tip: '12,5', force: 1.01, spin: 1.02, slip: 0.85,
        info: 'Hoa văn đậm, cán đầm tay. Hay gặp ở các câu lạc bộ Việt Nam.',
        look: {...maple, joint: '#17181b', wood: ['#3c1f5c', '#291440', '#140a22'], grain: '#c79bff22', points: ['#f1e3b8', '#8b5bd0'], ring: '#d8c27a', wrap: 'linen'}},
      omin: {name: 'O\'Min', type: 'Cơ mộc', price: 400, tip: '12,8', force: 1.02, spin: 1.0, slip: 0.88,
        info: 'Cán nhẹ, ra cơ gọn, hợp lối đánh nhanh.',
        look: {...maple, joint: '#8e939b', wood: ['#0f3d3a', '#0a2a28', '#051615'], grain: '#6fe0d022', points: ['#e8eaee', '#1a8f86'], ring: '#9fd8d0', wrap: 'sport'}},
      joss: {name: 'Joss', type: 'Cơ mộc', price: 600, tip: '13', force: 1.02, spin: 0.99, slip: 0.9,
        info: 'Kiểu Mỹ cổ điển, ngọn cứng, tiếng cơ chắc.',
        look: {...maple, joint: '#cfd2d6', wood: ['#6a3a16', '#4c280e', '#2a1507'], grain: '#f0b06a2a', points: ['#f3e9cf', '#1c1c1f'], ring: '#e9e2cc', wrap: 'linen'}},
      mcdermott: {name: 'McDermott', type: 'Cơ mộc', price: 650, tip: '12,75', force: 1.01, spin: 1.02, slip: 0.84,
        info: 'Gỗ phong vân mắt chim, khớp kín, cân đều.',
        look: {...maple, joint: '#cfd2d6', wood: ['#8c5a2a', '#6c421c', '#3c230d'], grain: '#ffd9a033', points: ['#1f4f86', '#f3e9cf'], ring: '#d8dade', wrap: 'linen'}},
      viking: {name: 'Viking', type: 'Cơ mộc', price: 550, tip: '12,75', force: 1.0, spin: 1.01, slip: 0.88,
        info: 'Màu nhuộm sâu, hoàn thiện mịn.',
        look: {...maple, joint: '#cfd2d6', wood: ['#5a1230', '#3e0c21', '#200610'], grain: '#ff9ab022', points: ['#e8d3a0', '#101013'], ring: '#e8d3a0', wrap: 'linen'}},
      pechauer: {name: 'Pechauer', type: 'Cơ mộc', price: 900, tip: '13', force: 1.02, spin: 1.02, slip: 0.82,
        info: 'Làm tại xưởng gia đình ở Mỹ, khớp ren nhanh, đường gỗ sắc.',
        look: {...maple, joint: '#d5d8dc', wood: ['#1b1512', '#120d0b', '#090605'], grain: '#c98a4a2a', points: ['#f1efe8', '#b5762e', '#7d1218'], ring: '#d8dade', wrap: 'linen'}},
      meucci: {name: 'Meucci', type: 'Cơ mộc', price: 1000, tip: '12,5', force: 0.98, spin: 1.09, slip: 0.7,
        info: 'Ngọn mềm, ăn xoáy nhiều. Cần tay êm.',
        look: {...maple, joint: '#f1efe8', wood: ['#164a7a', '#0f3355', '#081b2e'], grain: '#8fc8ff2a', points: ['#f1efe8', '#e0a93a'], ring: '#f1efe8', wrap: 'sport'}},
      schon: {name: 'Schon', type: 'Cơ mộc', price: 1200, tip: '13', force: 1.03, spin: 1.0, slip: 0.85,
        info: 'Khớp thép, đánh cứng và rõ tiếng.',
        look: {...maple, joint: '#e0e3e7', wood: ['#3a1a0c', '#281107', '#130803'], grain: '#e0884422', points: ['#f5f1e6', '#c0392b', '#1c3f6e'], ring: '#e0e3e7', wrap: 'linen'}},
      jacoby: {name: 'Jacoby', type: 'Cơ cacbon', price: 1500, tip: '12,3', force: 1.03, spin: 1.05, slip: 0.62,
        info: 'Ngọn cacbon, cán gỗ làm tay nhiều lớp.',
        look: {...carbon, joint: '#cfd2d6', wood: ['#7a4a1e', '#553212', '#2c1908'], grain: '#ffcf8a2a', points: ['#101013', '#e8d3a0'], ring: '#d9a13a', wrap: 'none'}},
      longoni: {name: 'Longoni', type: 'Cơ cacbon', price: 1900, tip: '12', force: 1.02, spin: 1.07, slip: 0.6,
        info: 'Dáng Ý thanh mảnh, ngọn nhỏ dễ đặt áp phê sâu.',
        look: {...carbon, joint: '#c9ccd2', wood: ['#0c4a2e', '#08331f', '#041a10'], grain: '#7fe0a822', points: ['#f1efe8', '#c0392b'], ring: '#c9ccd2', wrap: 'sport'}},
      p314: {name: 'Predator 314³', type: 'Cơ mộc', price: 700, tip: '12,75', force: 1.01, spin: 1.03, slip: .8,
        info: 'Ngọn gỗ phong ghép nhiều múi, ít lệch bi hơn ngọn gỗ liền.',
        look: {...maple, joint: '#17181b', wood: ['#1c1c20', '#141417', '#0c0c0e'], grain: '#ffffff10', points: ['#c8ccd2', '#7a0f14'], ring: '#b9bdc4', wrap: 'linen'}},
      z3: {name: 'Predator Z³', type: 'Cơ mộc', price: 1300, tip: '11,85', force: .98, spin: 1.08, slip: .65,
        info: 'Ngọn gỗ mảnh nhất, dễ đặt áp phê sâu nhưng cần tay đều.',
        look: {...maple, joint: '#17181b', wood: ['#1d3f63', '#152f4c', '#0c1d30'], grain: '#7fb1dc22', points: ['#e8edf2', '#5fa7d8'], ring: '#c8ccd2', wrap: 'linen'}},
      katana: {name: 'Katana 12,4', type: 'Cơ cacbon', price: 1000, tip: '12,4', force: 1.02, spin: 1.02, slip: .8,
        info: 'Ngọn sợi cacbon, thon đều kiểu cơ thủ chuyên nghiệp.',
        look: {...carbon, joint: '#8e939b', wood: ['#3a2413', '#28180c', '#170d06'], grain: '#d6924422', points: ['#d9a13a'], ring: '#d9a13a', wrap: 'linen'}},
      cynergy: {name: 'Cuetec Cynergy', type: 'Cơ cacbon', price: 1700, tip: '12,5', force: 1.03, spin: 1.04, slip: .6,
        info: 'Vỏ cacbon, lõi bọt xốp. Độ lệch đo được khoảng 1,24°.',
        look: {...carbon, joint: '#d5d8dc', wood: ['#e6e8ec', '#c8ccd2', '#8b9098'], grain: '#5a606a22', points: ['#15161a', '#1f6fb3'], ring: '#1f6fb3', wrap: 'sport'}},
      ignite: {name: 'Mezz Ignite', type: 'Cơ cacbon', price: 2300, tip: '12,2', force: 1.02, spin: 1.07, slip: .6,
        info: 'Ngọn cacbon có lõi giảm rung, đầu nhỏ, đi áp phê tốt.',
        look: {...carbon, joint: '#c9ccd2', wood: ['#6d1016', '#4a0a0f', '#26060a'], grain: '#ff7a5a22', points: ['#f1efe8', '#d8a441'], ring: '#d8a441', wrap: 'sport'}},
      revo: {name: 'Predator REVO', type: 'Cơ cacbon', price: 3200, tip: '12,4', force: 1.04, spin: 1.05, slip: .55,
        info: 'Cacbon nguyên ngọn. Độ lệch đo được khoảng 1,12°, bằng nửa gỗ phong thường.',
        look: {...carbon, joint: '#0d0d10', wood: ['#17181c', '#101114', '#08080a'], grain: '#ffffff0c', points: ['#c9201c', '#e8eaee'], ring: '#c9201c', wrap: 'none'}}
    },
    break: {
      clb: {name: 'Cơ phá câu lạc bộ', type: 'Cơ phá', price: 0, tip: '13', force: 1, spin: 1, slip: 1,
        info: 'Ngọn gỗ cứng, đầu tẩy cứng.',
        look: {...maple, joint: '#cfd2d6', wood: ['#111114', '#0d0d10', '#08080a'], grain: '#ffffff0c', points: ['#c9201c'], ring: '#c9201c', wrap: 'linen'}},
      hoalong: {name: 'PoolLab Hỏa Long', type: 'Cơ phá độc quyền PoolLab', price: 2600, tip: '13', force: 1.08, spin: 1.06, slip: .74, own: 1, face: 5.1,
        info: 'Rồng lửa trên sơn mài đen. Ngọn cacbon cứng, tẩy phenolic, sinh ra để phá bi.',
        look: {...carbon, joint: '#c3221c', wood: ['#1d1010', '#120909', '#080404'], grain: '#ff5a2a18', points: ['#f2a02c', '#c3221c'], ring: '#f2a02c', wrap: 'none'}},
      breach: {name: 'Cuetec Breach', type: 'Cơ phá cacbon', price: 1400, tip: '13', force: 1.06, spin: 1.05, slip: 0.78,
        info: 'Ngọn cacbon cứng, tẩy phenolic, truyền lực thẳng.',
        look: {...carbon, joint: '#d5d8dc', wood: ['#e6e8ec', '#b9bdc4', '#5a606a'], grain: '#30343a22', points: ['#15161a', '#c9201c'], ring: '#15161a', wrap: 'sport'}},
      peribreak: {name: 'Peri Break', type: 'Cơ phá', price: 600, tip: '13', force: 1.03, spin: 1.02, slip: 0.9,
        info: 'Cán đầm, dễ giữ bi cái giữa bàn.',
        look: {...maple, joint: '#17181b', wood: ['#3c1f5c', '#291440', '#140a22'], grain: '#c79bff22', points: ['#f1e3b8'], ring: '#d8c27a', wrap: 'linen'}},
      pb2: {name: 'Mezz Power Break 2', type: 'Cơ phá', price: 900, tip: '13', force: 1.04, spin: 1.05, slip: .85,
        info: 'Ngọn Deep Impact 13 mm, tẩy Sonic cứng.',
        look: {...maple, joint: '#c9ccd2', wood: ['#7d1218', '#560c11', '#2b0609'], grain: '#ff8a6a22', points: ['#f1efe8'], ring: '#d8dade', wrap: 'sport'}},
      bkrush: {name: 'Predator BK Rush', type: 'Cơ phá cacbon', price: 1900, tip: '12,9', force: 1.08, spin: 1.1, slip: .7,
        info: 'Ngọn cacbon 12,9 mm, khoảng 18 oz. Ra cơ nhanh nên phá mạnh nhất.',
        look: {...carbon, joint: '#0d0d10', wood: ['#1a1b1f', '#121316', '#08080a'], grain: '#ffffff0c', points: ['#e2452f', '#f2b134'], ring: '#e2452f', wrap: 'sport'}}
    },
    jump: {
      clb: {name: 'Cơ nhảy câu lạc bộ', type: 'Cơ nhảy', price: 0, tip: '14', force: 1, spin: 1, slip: 1,
        info: 'Ngắn và nhẹ, đầu tẩy cứng.',
        look: {...maple, joint: '#cfd2d6', wood: ['#17406e', '#12345b', '#0b2340'], grain: '#6fa8dc22', points: ['#e9eef2'], ring: '#c8ccd2', wrap: 'linen'}},
      canhlac: {name: 'PoolLab Cánh Lạc', type: 'Cơ nhảy độc quyền PoolLab', price: 1800, tip: '14', force: 1.06, spin: 1.12, slip: .78, own: 1,
        info: 'Chim Lạc bay trên nền đồng xanh. Ngắn, nhẹ, bật bi cao.',
        look: {...carbon, joint: '#9fd8c8', wood: ['#0d3a38', '#092826', '#041413'], grain: '#5fe0d022', points: ['#d8f4e6', '#5fa79a'], ring: '#bfe8d8', wrap: 'none'}},
      airshooter: {name: 'Mezz Airshooter', type: 'Cơ nhảy', price: 700, tip: '14', force: 1.03, spin: 1.06, slip: 0.88,
        info: 'Nhẹ tay, bật bi đều ở cự ly gần.',
        look: {...maple, joint: '#c9ccd2', wood: ['#7d1218', '#560c11', '#2b0609'], grain: '#ff8a6a22', points: ['#f1efe8'], ring: '#d8dade', wrap: 'sport'}},
      propel: {name: 'Cuetec Propel', type: 'Cơ nhảy cacbon', price: 1100, tip: '13,75', force: 1.05, spin: 1.1, slip: 0.8,
        info: 'Ba khúc, đổi được độ dài. Hợp cú nhảy xa.',
        look: {...carbon, joint: '#d5d8dc', wood: ['#e6e8ec', '#b9bdc4', '#5a606a'], grain: '#30343a22', points: ['#15161a', '#1f6fb3'], ring: '#1f6fb3', wrap: 'sport'}},
      airrush: {name: 'Predator Air Rush', type: 'Cơ nhảy cacbon', price: 1400, tip: '14', force: 1.07, spin: 1.15, slip: .75,
        info: 'Dài 1,02 m, chỉ khoảng 8,1 oz. Bi bật cao và xa hơn.',
        look: {...carbon, joint: '#0d0d10', wood: ['#123c3a', '#0c2928', '#061615'], grain: '#5fe0d022', points: ['#5fe0d0'], ring: '#5fe0d0', wrap: 'sport'}}
    }
  };
  /* Tables. make replaces numbers of the pool profile in physics.js. The mouth of a
     corner in inches is .1414 times corner. Rebound of Olhausen, Gold Crown and
     Diamond were fitted to the measured bank shots of Dr. Dave Alciatore's TP B.28,
     the others lie between them. */
  const tables = {
    aileex: {name: 'Aileex 9020', price: 0, info: 'Bàn câu lạc bộ phổ biến ở Việt Nam. Băng K66, lỗ góc khoảng 11,5 cm.', mouth: '11,5 cm', pocket: 'gutter',
      make: {corner: 32, side: 25.5, rebound: .95, grip: .22, slide: 800, roll: 48},
      look: {top: '#3a1a10', side: '#231009', leg: '#170a06', metal: '#a9adb3', sight: '#f3f2ec', grain: 1}},
    hollywood: {name: 'Hollywood', price: 200, info: 'Khung lớn, gặp nhiều ở quán Việt Nam. Băng vừa, lỗ dễ nhận bi.', mouth: '12,2 cm', pocket: 'gutter',
      make: {corner: 34, side: 26.5, rc: 23.2, rebound: .96, grip: .21, slide: 795, roll: 47},
      look: {top: '#5a1712', side: '#34100c', leg: '#240a08', metal: '#c2a15a', sight: '#f6efdc', grain: 1}},
    aplus: {name: 'Aplus', price: 450, info: 'Bàn của Việt Nam, dùng ở giải vô địch quốc gia. Nỉ khô, bi chạy đều.', mouth: '11,7 cm', pocket: 'pocket',
      make: {corner: 32.6, side: 25.8, rc: 22.8, rebound: 1.0, grip: .19, slide: 765, roll: 42},
      look: {top: '#17181c', side: '#a31d22', leg: '#121317', metal: '#b9bec6', sight: '#f3f2ec'}},
    mit: {name: 'Mit', price: 350, info: 'Dáng gọn, băng êm, hay thấy ở các câu lạc bộ mới.', mouth: '11,8 cm', pocket: 'pocket',
      make: {corner: 32.8, side: 26, rebound: .98, grip: .20, slide: 780, roll: 44},
      look: {top: '#8b8f96', side: '#1d2026', leg: '#15171b', metal: '#e2e5ea', sight: '#17181b'}},
    min: {name: 'Min', price: 900, info: 'Hàng Hàn Quốc, nổi tiếng từ bàn 3 băng. Băng nảy đều, ít mất lực.', mouth: '11,6 cm', pocket: 'pocket',
      make: {corner: 32.3, side: 25.6, rc: 22.7, rebound: 1.03, grip: .19, slide: 755, roll: 41},
      look: {top: '#e4e2da', side: '#23262c', leg: '#e4e2da', metal: '#8f959e', sight: '#17181b'}},
    gabriels: {name: 'Gabriels', price: 1100, info: 'Bàn Bỉ, gỗ tối, bật băng dài và êm.', mouth: '11,8 cm', pocket: 'pocket',
      make: {corner: 32.8, side: 26, dc: 4.8, rebound: 1.02, grip: .20, slide: 760, roll: 41, facing: .74},
      look: {top: '#2b1a12', side: '#1a0f0a', leg: '#150c08', metal: '#c3a35a', sight: '#efe6cf', grain: 1}},
    gc6: {name: 'Brunswick Gold Crown VI', price: 1500, info: 'Bản thi đấu của Gold Crown, lỗ góc 4,5 inch, băng nhanh.', mouth: '11,4 cm', pocket: 'pocket',
      make: {corner: 31.8, side: 25.4, rc: 22.5, dc: 5, rebound: 1.04, grip: .19, slide: 755, roll: 41, jaw: 10},
      look: {top: '#6b4326', side: '#0f1013', leg: '#a7abb2', metal: '#d5d9df', sight: '#f3f2ec', grain: 1}},
    connelly: {name: 'Connelly', price: 650, info: 'Gỗ sồi đặc, chân chạm, lỗ rộng cho người mới tập.', mouth: '12,6 cm', pocket: 'pocket',
      make: {corner: 35, side: 27.2, rc: 23.8, rs: 24.8, rebound: .97, grip: .20, slide: 785, roll: 46, facing: .70},
      look: {top: '#a8743c', side: '#6e4520', leg: '#5a3718', sight: '#fbf5e4', grain: 1}},
    schmidt: {name: 'A.E. Schmidt', price: 750, info: 'Kiểu Mỹ xưa, gỗ gụ đỏ, bi bật mềm.', mouth: '12,5 cm', pocket: 'pocket',
      make: {corner: 34.8, side: 27, rc: 23.5, rebound: .95, grip: .21, slide: 790, roll: 46, facing: .68},
      look: {top: '#7a2f1c', side: '#4a1a0f', leg: '#35120a', metal: '#b98d4a', sight: '#f6efdc', grain: 1}},
    olhausen: {name: 'Olhausen', price: 500, info: 'Băng êm, miệng lỗ bọc mềm nên dễ nhận bi. Bi bật ra dài.', mouth: '12,5 cm', pocket: 'pocket',
      make: {corner: 34.8, side: 27, rc: 23.5, rs: 24.5, rebound: .96, grip: .20, slide: 780, roll: 45, facing: .68},
      look: {top: '#6e3f20', side: '#472711', leg: '#38200f', sight: '#f7f3e6', grain: 1}},
    goldcrown: {name: 'Brunswick Gold Crown', price: 800, info: 'Bàn cổ điển, lỗ rộng khoảng 5 inch, kệ lỗ 1,5 inch, có máng thu bi.', mouth: '12,7 cm', pocket: 'gutter',
      make: {corner: 35.4, side: 27.5, rc: 24, rs: 25, dc: 4.5, rebound: 1.01, grip: .19, slide: 780, roll: 44},
      look: {top: '#4b2a1a', side: '#17171a', leg: '#26272b', metal: '#c3c7cd', sight: '#f3f2ec', grain: 1}},
    rasson: {name: 'Rasson', price: 1200, info: 'Băng K55. Rasson từng được dùng ở Hanoi Open và Reyes Cup.', mouth: '11,9 cm', pocket: 'pocket',
      make: {corner: 33.2, side: 26, rc: 23, dc: 5.2, rebound: 1.03, grip: .18, slide: 750, roll: 41, jaw: 10},
      look: {top: '#bcbdbc', side: '#121316', leg: '#0d0e10', sight: '#17181b'}},
    diamond: {name: 'Diamond', price: 1600, info: 'Băng nảy nhất, lỗ góc 4,5 inch, kệ sâu. Bi chạy nhanh và bật băng ngắn.', mouth: '11,4 cm', pocket: 'pocket',
      make: {corner: 31.8, side: 25.5, rc: 22.5, dc: 6.2, rebound: 1.06, grip: .19, slide: 750, roll: 40, jaw: 11.5, facing: .82},
      look: {top: '#101013', side: '#0a0a0c', leg: '#08080a', sight: '#f3f2ec', gloss: 1}},
    apex: {name: 'Predator Apex', price: 2200, info: 'Lỗ góc chỉ 4,25 inch. Dành cho người ngắm chắc tay.', mouth: '10,8 cm', pocket: 'pocket',
      make: {corner: 30, side: 25, rc: 21.6, rs: 23, dc: 5.5, rebound: 1.04, grip: .17, slide: 740, roll: 39, jaw: 10.5, facing: .82},
      look: {top: '#26282d', side: '#101114', leg: '#0b0b0d', metal: '#6d727a', sight: '#e9ebee'}}
  };
  /* Balls. colors: cue ball and 1 to 8, the stripes repeat 1 to 7. cap: the ends of a
     striped ball. badge, ink, plate, rim: the number and what it stands on. */
  const balls = {
    tv: {name: 'Truyền hình', price: 0, info: 'Màu đậm, đầu sọc đen, số trên khiên. Dễ nhìn trên màn hình.', colors: ['#efe8cd', '#f5a11f', '#0f55cc', '#cc1013', '#f25f5b', '#4c1fe2', '#0d7d50', '#a9430f', '#111113'], cap: '#111113', badge: 'shield', ink: '#101114', plate: '#fbf7ea'},
    classic: {name: 'Cổ điển', price: 0, info: 'Bộ bi quen thuộc ở mọi quán: đầu sọc trắng, số trong vòng tròn.', colors: ['#f4efdc', '#f2b91c', '#1546a8', '#c51a1d', '#4b2a86', '#e8681c', '#0c6b41', '#7a1f1a', '#111113'], cap: '#f4efdc', badge: 'circle', ink: '#101114', plate: '#fbf8ee'},
    aramith: {name: 'Aramith Premier', price: 300, info: 'Nhựa phenolic Bỉ. Màu chuẩn, bóng sâu.', colors: ['#f7f3e6', '#f4c018', '#0f3f9c', '#d0171b', '#3f2380', '#ef7a1d', '#0a5f3a', '#8a231c', '#0d0d0f'], cap: '#f7f3e6', badge: 'circle', ink: '#0d0d0f', plate: '#ffffff', dot: '#c51a1d'},
    procup: {name: 'Aramith Pro Cup', price: 500, info: 'Bi 4 hồng, bi 7 nâu nhạt cho máy quay, sọc trắng.', colors: ['#f7f3e6', '#f7c21c', '#1450b8', '#d3131c', '#f06a8c', '#5a2ac0', '#0c8250', '#b07a48', '#0d0d0f'], cap: '#f7f3e6', badge: 'ring', ink: '#0d0d0f', plate: '#ffffff', rim: '#0d0d0f', dot: '#c51a1d'},
    cyclop: {name: 'Cyclop', price: 600, info: 'Màu rất tươi, vòng số mảnh.', colors: ['#fbf9f2', '#ffd21e', '#0a6cff', '#ff2a2a', '#ff5fa2', '#7a2bff', '#00a85a', '#c8651b', '#101013'], cap: '#fbf9f2', badge: 'ring', ink: '#101013', plate: '#ffffff', rim: '#8a8f98', dot: '#0a6cff'},
    dynas: {name: 'Dynaspheres', price: 800, info: 'Tông trầm sang, số trên lục giác.', colors: ['#f3eee0', '#d99a1a', '#123a7a', '#a51219', '#c84a72', '#3a1f7a', '#0a5a4a', '#6e3a1c', '#0b0b0d'], cap: '#1a1b20', badge: 'hex', ink: '#f3eee0', plate: '#16171b', rim: '#c3a35a', dot: '#c3a35a'},
    ivory: {name: 'Ngà cổ', price: 400, info: 'Màu ngả vàng như bộ bi cũ trăm năm, số có chân.', colors: ['#e8d9b0', '#d0962c', '#35547c', '#9c3028', '#5c3a66', '#b8652c', '#3e6a4a', '#6a2f24', '#22201e'], cap: '#e8d9b0', badge: 'circle', ink: '#2a2118', plate: '#f0e4c2', serif: 1, dot: '#6a2f24', pattern: 'flakes'},
    marble: {name: 'Cẩm thạch', price: 900, info: 'Vân đá chạy quanh bi, không viên nào giống viên nào.', colors: ['#f3f1ea', '#d9a32a', '#1f4f96', '#a81e22', '#b04a78', '#4a2f8a', '#17684a', '#7a3a22', '#141416'], cap: '#e9e6dd', badge: 'ring', ink: '#141416', plate: '#fbfaf5', rim: '#b08a3a', dot: '#b08a3a', pattern: 'marble'},
    galaxy: {name: 'Ngân hà', price: 1300, info: 'Bụi sao trong nhựa tối.', colors: ['#eceaf6', '#b8791e', '#123a9c', '#9c1238', '#b03a9a', '#3a1a9c', '#0a6a6a', '#8a3a14', '#0c0c18'], cap: '#0c0c18', badge: 'ring', ink: '#e9e6ff', plate: '#14142a', rim: '#8f86ff', dot: '#5a4ad0', pattern: 'stars'},
    candy: {name: 'Kẹo ngọt', price: 700, info: 'Màu kem, vân xoắn như kẹo.', colors: ['#fffaf0', '#ffd257', '#5aa8f0', '#f0626a', '#ff9ac0', '#a884f0', '#5ccf9a', '#e0925a', '#4a4048'], cap: '#fffaf0', badge: 'circle', ink: '#4a4048', plate: '#ffffff', dot: '#f0626a', pattern: 'swirl'},
    ember: {name: 'Than hồng', price: 1500, info: 'Nhựa đen nứt ánh lửa, số màu cam.', colors: ['#f1e6d4', '#6a4a10', '#142a4a', '#5a1010', '#5a2038', '#2e1a52', '#10402c', '#4a2412', '#0a0a0b'], cap: '#0a0a0b', badge: 'hex', ink: '#ffb04a', plate: '#141012', rim: '#ff7a1e', dot: '#ff7a1e', pattern: 'ember'}
  };
  /* Tables of the other games; they come with the game. */
  const fixed = {
    chinese: {name: 'Bàn heyball', pocket: 'net', make: {rebound: .96, grip: .20}, look: {top: '#4a1020', side: '#240810', leg: '#1a060c', metal: '#c3a35a', sight: '#f3f2ec'}},
    snooker: {name: 'Bàn snooker', pocket: 'net', make: {rebound: .98, grip: .20}, look: {top: '#3f180d', side: '#291008', leg: '#220d07', sight: '#3f180d'}},
    carom: {name: 'Bàn carom', pocket: 'pocket', make: {rebound: 1.05, grip: .20}, look: {top: '#d6d4cc', side: '#1a1b1f', leg: '#d6d4cc', sight: '#17181b'}},
    three: {name: 'Bàn carom', pocket: 'pocket', make: {rebound: 1.05, grip: .20}, look: {top: '#d6d4cc', side: '#1a1b1f', leg: '#d6d4cc', sight: '#17181b'}}
  };
  const plain = {name: 'Bàn PoolLab', pocket: 'pocket', make: null, look: {top: '#141416', side: '#0c0c0e', leg: '#0b0b0d', sight: '#f3f2ec'}};
  /* Places to play. room: the file in rooms/ that holds the place, built by tools/rooms.
     Pictures for the shop: shop/arena-ID.jpg.
     seats: where the two players wait, as [x, z, direction, height, 1 for a stool], from
     the middle of the room; they are the sofas and chairs that tools/rooms put there. */
  const chairs = [[-1090, -1050, .80, 172], [1090, -1050, -.80, 172]];
  const arenas = {
    club: {name: 'Quán PoolLab', price: 0, room: 'club', seats: [[-102, -1435, 0, 170], [602, -1435, 0, 170]], info: 'Quầy bar, đèn lục giác, sofa da đỏ, nhiều bàn bên cạnh.'},
    saigon: {name: 'Quán đầu ngõ', price: 200, room: 'saigon', seats: [[690, -1300, -.30, 118, 1], [1240, -1300, -.35, 118, 1]], info: 'Gạch bông, tường sơn xanh, ghế nhựa, quạt trần, tủ nước ngọt.'},
    villa: {name: 'Phòng bi-a gia đình', price: 500, room: 'villa', seats: [[-136, 1260, Math.PI, 170], [136, 1260, Math.PI, 170]], info: 'Sàn gỗ, vách ốp óc chó, lò sưởi, kệ sách và đèn vàng.'},
    loft: {name: 'Loft gạch đỏ', price: 700, room: 'loft', seats: [[120, 1420, Math.PI, 170], [380, 1420, Math.PI, 170]], info: 'Tường gạch, sàn bê tông, cửa sổ lớn nhìn ra biển lúc hoàng hôn.'},
    terrace: {name: 'Sân thượng hoàng hôn', price: 900, room: 'terrace', seats: [[1680, 250, -Math.PI / 2, 170], [1680, -30, -Math.PI / 2, 170]], info: 'Sàn gỗ ngoài trời, dây đèn, sofa, biển bốn phía.'},
    hanoi: {name: 'Hanoi Open', price: 600, room: 'hanoi', seats: chairs, info: 'Thảm đỏ, bảng LED trắng, bốn phía khán đài.'},
    reyes: {name: 'Reyes Cup', price: 1000, room: 'reyes', seats: chairs, info: 'Sàn nửa cam nửa xanh, bảng LED màu, giàn đèn lớn.'},
    plp: {name: 'Premier League Pool', price: 1400, room: 'plp', seats: chairs, info: 'Sàn đen, đèn tím hồng cam kiểu Miami.'},
    heyball: {name: 'Heyball Masters', price: 700, room: 'heyball', seats: chairs, info: 'Thảm xanh dương, LED xanh đỏ, màn hình lớn.'},
    carom: {name: 'Carom thế giới', price: 700, room: 'carom', seats: chairs, info: 'Thảm xanh dịu, bảng trắng, không khí yên tĩnh.'}
  };
  /* The players. All names, ranks and ways of playing are made up.
     league pro: level is fixed, club: chosen before the match.
     style, temper, likes: how the computer plays them (cpu.js), can be changed in the
     game. size: 1 is 1.72 m. lady: sits and stands with the knees together. Shape and
     clothes: people/ID.js, made by tools/people. build and form: the figure and the way of
     standing at the table, made up to suit each character (people.js, shaped and FORM). */
  const groups = {pro: 'Tuyển thủ', idol: 'Idol bi-a', house: 'Quán PoolLab', own: 'Tự do'};
  const people = {
    dore: {name: 'Tuấn Doreamon', group: 'pro', league: 'pro', level: 'cn', style: 'even', temper: 'calm', likes: ['route'], size: 1.0, build: {legs: -9, sh: 1, chest: 1.05, waist: 1.12, hips: 1.05, arm: 1.06, thigh: 1.07}, form: {turn: 0.5, el: 0.12, up: 66, front: [38, -14], rear: [-30, 0], toe: 0.55}, back: '#ffffff', cue: 'ignite', info: 'Lúc nào cũng có bảo bối trong túi. Đi bi chắc, ít khi vội.'},
    star: {name: 'Hoàng Star', group: 'pro', league: 'pro', level: 'cn', style: 'even', temper: 'calm', likes: ['route', 'spin'], size: 1.0, build: {legs: 5, sh: 5, chest: 1.04, waist: 0.94, arm: 1.04}, form: {turn: 0.42, el: -0.02, up: 47, front: [78, -30], rear: [-64, 8], toe: 0.6}, back: '#ffffff', cue: 'revo', info: 'Ngôi sao của quán. Công thủ đều, điều bi gọn.'},
    bap: {name: 'Kiên Bắp Rang', group: 'pro', league: 'pro', level: 'cn', style: 'even', temper: 'showy', likes: ['route', 'bank'], size: .99, build: {legs: 2, sh: -3, chest: 0.95, waist: 0.95, arm: 0.93, thigh: 0.95}, form: {turn: 0.86, el: 0.14, up: 62, front: [72, -18], rear: [-60, -2], toe: 1.05}, back: '#ffffff', cue: 'z3', info: 'Đường bi nổ lách tách, cú khó cũng dám đánh.'},
    bado: {name: 'Anh Ba Đô', group: 'pro', league: 'pro', level: 'cn', style: 'attack', temper: 'calm', likes: ['power'], size: .985, build: {legs: -4, sh: 6, chest: 1.09, waist: 1.04, arm: 1.12, thigh: 1.06}, form: {turn: 0.55, el: 0.1, up: 60, front: [66, -52], rear: [-58, 30], toe: 0.95}, back: '#ffffff', cue: 'ignite', info: 'Vào bi nhanh, dứt khoát, đánh xong mới cười.'},
    xiec: {name: 'Chú Tư Xiếc', group: 'pro', league: 'pro', level: 'cn', style: 'guard', temper: 'calm', likes: ['route', 'bank', 'hide'], size: .98, build: {legs: -8, sh: -4, chest: 0.96, waist: 1.12, hips: 0.98, arm: 0.9, thigh: 0.92}, form: {turn: 0.58, el: 0.4, up: 104, front: [46, -22], rear: [-40, 4], toe: 0.8}, back: '#ffffff', cue: 'dongson', info: 'Lớn tuổi nhất quán. A băng và giấu bi như làm xiếc.'},
    jack: {name: 'Jack Búa Tạ', group: 'pro', league: 'pro', level: 'cn', style: 'attack', temper: 'calm', likes: ['power', 'jump'], size: 1.05, build: {legs: 4, sh: 11, chest: 1.14, waist: 1.06, hips: 1.04, arm: 1.22, thigh: 1.14}, form: {turn: 0.55, el: 0.16, up: 70, front: [66, -52], rear: [-58, 30], toe: 0.95}, back: '#ffffff', cue: 'cynergy', info: 'Cú phá như búa tạ, bị che là nhảy.'},
    leo: {name: 'Leo Băng Giá', group: 'pro', league: 'pro', level: 'cn', style: 'even', temper: 'careful', likes: ['spin'], size: 1.045, build: {legs: 12, sh: 1, chest: 0.95, waist: 0.92, arm: 0.92, thigh: 0.92}, form: {turn: 0.3, el: 0.02, up: 46, front: [22, -34], rear: [-26, 18], toe: 0.24}, back: '#ffffff', cue: 'cynergy', info: 'Lạnh và chính xác. Bi khó mấy cũng tính ra đường.'},
    kiet: {name: 'Kiệt Kín Kẽ', group: 'pro', league: 'pro', level: 'cn', style: 'guard', temper: 'careful', likes: ['hide'], size: 1.0, build: {legs: -2, sh: -1, chest: 0.98, waist: 1, arm: 0.97}, form: {turn: 0.3, el: 0.08, up: 52, front: [22, -34], rear: [-26, 18], toe: 0.24}, back: '#ffffff', cue: 'ignite', info: 'Đánh kỹ, thủ kín. Ít khi để hở một bi.'},
    nang: {name: 'Chị Nắng', group: 'pro', league: 'pro', level: 'cn', style: 'attack', temper: 'calm', likes: ['power'], size: .945, build: {legs: 7, sh: 1, chest: 1.02, waist: 0.96, hips: 1.03, thigh: 1.02}, form: {turn: 0.42, el: -0.02, up: 47, front: [78, -30], rear: [-64, 8], toe: 0.6}, hand: .88, lady: true, back: '#ffffff', cue: 'phuong', info: 'Vào bi dứt khoát, thắng thua gì cũng vui.'},
    keo: {name: 'Kẹo Dừa', group: 'pro', league: 'pro', level: 'cn', style: 'guard', temper: 'careful', likes: ['hide'], size: .935, build: {legs: -4, sh: -1, chest: 1, waist: 1.02, hips: 1.04}, form: {turn: 0.5, el: 0.16, up: 66, front: [38, -14], rear: [-30, 0], toe: 0.55}, hand: .87, lady: true, back: '#ffffff', cue: 'cynergy', info: 'Bình tĩnh, chắc từng bi, bám dai như kẹo.'},
    may: {name: 'Mây Lãng Tử', group: 'idol', league: 'pro', level: 'a', style: 'attack', temper: 'showy', likes: ['route', 'spin'], size: 1.01, build: {legs: 13, sh: -2, chest: 0.92, waist: 0.88, arm: 0.88, thigh: 0.88}, form: {turn: 0.42, el: -0.05, up: 45, front: [78, -30], rear: [-64, 8], toe: 0.6}, back: '#ffffff', cue: 'vumon', info: 'Tóc dài, áo đen. Thích đi đường đẹp cho người xem.'},
    soc: {name: 'Sóc Nhảy', group: 'idol', league: 'pro', level: 'b', style: 'even', temper: 'hasty', likes: ['jump'], size: .945, build: {legs: -6, sh: -5, chest: 0.92, waist: 0.9, arm: 0.88, thigh: 0.9}, form: {turn: 0.5, el: 0.06, up: 52, front: [38, -14], rear: [-30, 0], toe: 0.55}, hand: .95, back: '#ffffff', cue: 'p314', info: 'Nhỏ tuổi mà gan. Đánh nhanh, bị che là nhảy.'},
    phao: {name: 'Pháo Đại', group: 'idol', league: 'pro', level: 'c', style: 'attack', temper: 'hasty', likes: ['power'], size: 1.0, build: {legs: 0, sh: 8, chest: 1.1, waist: 1.02, arm: 1.16, thigh: 1.1}, form: {turn: 0.55, el: 0.1, up: 60, front: [66, -52], rear: [-58, 30], toe: 0.95}, back: '#ffffff', cue: 'z3', info: 'Thích sút mạnh, vào là đánh.'},
    ho: {name: 'Hổ Giấy', group: 'idol', league: 'pro', level: 'c', style: 'attack', temper: 'showy', likes: ['bank', 'combo'], size: 1.0, build: {legs: -5, sh: 9, chest: 1.12, waist: 1.12, hips: 1.04, arm: 1.18, thigh: 1.1}, form: {turn: 0.58, el: 0.3, up: 88, front: [46, -22], rear: [-40, 4], toe: 0.8}, back: '#ffffff', cue: 'joss', info: 'Nhìn dữ mà hiền. Mê cân băng và cộng bi.'},
    kem: {name: 'Kem Dâu', group: 'idol', league: 'pro', level: 'd', style: 'even', temper: 'careful', likes: ['spin'], size: .94, build: {legs: 4, sh: -2, chest: 0.97, waist: 0.94, hips: 0.98, thigh: 0.96}, form: {turn: 0.5, el: 0.1, up: 54, front: [38, -14], rear: [-30, 0], toe: 0.55}, hand: .87, lady: true, back: '#ffffff', cue: 'cynergy', info: 'Ngắm kỹ, đánh nhẹ.'},
    swan: {name: 'Thiên Nga', group: 'idol', league: 'pro', level: 'd', style: 'attack', temper: 'showy', likes: ['route'], size: .905, build: {legs: 11, sh: -1, chest: 0.98, waist: 0.9, hips: 1.02, arm: 0.94, thigh: 0.95}, form: {turn: 0.42, el: -0.02, up: 47, front: [88, -22], rear: [-64, 8], toe: 0.6}, hand: .86, lady: true, back: '#ffffff', cue: 'sen', info: 'Dáng ra cơ đẹp, thích bi khó.'},
    trang: {name: 'Trăng Khuyết', group: 'idol', league: 'pro', level: 'd', style: 'guard', temper: 'calm', likes: ['hide'], size: .95, build: {legs: 2, sh: 0, chest: 1, waist: 0.98, hips: 1.06, thigh: 1.05}, form: {turn: 0.3, el: 0.02, up: 46, front: [22, -34], rear: [-26, 18], toe: 0.24}, hand: .87, lady: true, back: '#ffffff', cue: 'cynergy', info: 'Đánh chắc, hay giấu bi cái.'},
    bong: {name: 'Gấu Bông', group: 'idol', league: 'pro', level: 'f', style: 'even', temper: 'calm', likes: ['route'], size: .93, build: {legs: -7, sh: 1, chest: 1.04, waist: 1.1, hips: 1.08, arm: 1.06, thigh: 1.1}, form: {turn: 0.58, el: 0.28, up: 84, front: [46, -22], rear: [-40, 4], toe: 0.8}, hand: .87, lady: true, back: '#ffffff', cue: 'p314', info: 'Đang tập, chơi vui là chính.'},
    phong: {name: 'Phong Lốc', group: 'house', league: 'pro', level: 'cn', style: 'attack', temper: 'showy', likes: ['power'], size: 1.02, build: {legs: 8, sh: 7, chest: 1.05, waist: 0.93, arm: 1.08, thigh: 1.02}, form: {turn: 0.55, el: 0.04, up: 50, front: [66, -52], rear: [-58, 30], toe: 0.95}, back: '#ffffff', cue: 'neon', info: 'Sút như gió, thấy khe là đánh. Ít khi chịu thủ.'},
    khai: {name: 'Khải Thước', group: 'house', league: 'pro', level: 'cn', style: 'even', temper: 'careful', likes: ['hide'], size: 1.035, build: {legs: 9, sh: -2, chest: 0.94, waist: 0.93, arm: 0.9, thigh: 0.92}, form: {turn: 0.36, el: 0.02, up: 46, front: [22, -34], rear: [-26, 18], toe: 0.24}, back: '#16356e', cue: 'revo', info: 'Tính bi như kẻ thước. Bi chắc thì vào, khó thì giấu.'},
    lam: {name: 'Lam Sương', group: 'house', league: 'pro', level: 'a', style: 'guard', temper: 'careful', likes: ['hide'], size: .955, build: {legs: 5, sh: 0, chest: 0.97, waist: 0.93, hips: 0.98}, form: {turn: 0.3, el: 0.02, up: 46, front: [22, -34], rear: [-26, 18], toe: 0.24}, hand: .9, lady: true, back: '#1c4f8f', cue: 'cynergy', info: 'Kiên nhẫn, thủ rất kín. Chờ bạn lỗi rồi dọn bàn.'},
    long: {name: 'Long Sấm', group: 'house', league: 'pro', level: 'a', style: 'attack', temper: 'showy', likes: ['bank', 'jump'], size: 1.0, build: {legs: 1, sh: 8, chest: 1.1, waist: 0.98, arm: 1.15, thigh: 1.08}, form: {turn: 0.86, el: 0.14, up: 62, front: [72, -18], rear: [-60, -2], toe: 1.05}, back: '#f0d78a', cue: 'longvan', info: 'Lực lớn, thích cú cân và cú nhảy.'},
    dang: {name: 'Đăng Nhím', group: 'house', league: 'pro', level: 'b', style: 'even', temper: 'hasty', likes: [], size: .985, build: {legs: -3, sh: -2, chest: 0.96, waist: 0.95, arm: 0.95}, form: {turn: 0.62, el: 0.16, up: 66, front: [38, -14], rear: [-30, 0], toe: 0.55}, back: '#ffffff', cue: 'p314', info: 'Đánh nhanh, chắc bi gần, điều bi gọn.'},
    vy: {name: 'Vy Chớp', group: 'house', league: 'pro', level: 'b', style: 'attack', temper: 'hasty', likes: ['bank'], size: .94, build: {legs: 3, sh: 2, chest: 1.02, waist: 0.95, arm: 1.03, thigh: 1}, form: {turn: 0.86, el: 0.05, up: 52, front: [72, -18], rear: [-60, -2], toe: 1.05}, hand: .9, lady: true, back: '#ffffff', cue: 'cynergy', info: 'Ra cơ dứt khoát, mê cú băng.'},
    my: {name: 'My Mèo', group: 'house', league: 'pro', level: 'c', style: 'guard', temper: 'calm', likes: ['spin'], size: .93, build: {legs: -2, sh: -2, chest: 0.98, waist: 0.95, hips: 1.03}, form: {turn: 0.5, el: 0.2, up: 74, front: [38, -14], rear: [-30, 0], toe: 0.55}, hand: .88, lady: true, back: '#ffe2ee', cue: 'p314', info: 'Khéo giấu bi cái, đánh nhẹ tay.'},
    son: {name: 'Sơn Kính', group: 'house', league: 'club', level: 'd', style: 'even', temper: 'calm', likes: [], size: 1.0, build: {legs: 0, sh: -1, waist: 1.05, arm: 0.98}, info: 'Tan làm là ghé quán. Đánh đều tay.'},
    dung: {name: 'Dũng Râu', group: 'house', league: 'club', level: 'e', style: 'guard', temper: 'careful', likes: ['hide'], size: 1.01, build: {legs: -6, sh: 5, chest: 1.08, waist: 1.16, hips: 1.04, arm: 1.1, thigh: 1.04}, form: {turn: 0.58, el: 0.4, up: 104, front: [46, -22], rear: [-40, 4], toe: 0.8}, info: 'Chủ quán cũ, đánh chậm mà chắc.'},
    bao: {name: 'Bảo Béo', group: 'house', league: 'club', level: 'f', style: 'attack', temper: 'showy', likes: ['power'], size: 1.02, build: {legs: -6, sh: 4, chest: 1.04, waist: 1.08, arm: 1.05}, form: {turn: 0.72, el: 0.34, up: 96, front: [46, -22], rear: [-40, 4], toe: 0.8}, hand: 1.06, info: 'Vui tính, thích sút mạnh.'},
    ti: {name: 'Tí Còi', group: 'house', league: 'club', level: 'h', style: 'attack', temper: 'hasty', likes: ['power'], size: .975, info: 'Mới tập chơi, gặp bi nào sút bi đó.'},
    toi: {name: 'Bạn', group: 'own', league: 'club', level: 'e', style: 'even', temper: 'calm', likes: [], size: 1.02, back: '#ffffff', info: 'Nhân vật của bạn: tóc vuốt ngược, đeo kính.'},
    cole: {name: 'Tèo Cờ Lê', group: 'own', league: 'club', level: 'e', style: 'even', temper: 'calm', likes: ['spin'], size: 1.0, back: '#d9d3c2', info: 'Tan ca ở xưởng là ghé quán, chưa kịp thay đồ bảo hộ.'},
    quan: {name: 'Minh Quân', group: 'own', league: 'club', level: 'e', style: 'attack', temper: 'hasty', likes: ['power'], size: 1.01, info: 'Tóc ngắn, dáng thể thao. Ra cơ nhanh.'},
    bach: {name: 'Hoàng Bách', group: 'own', league: 'club', level: 'e', style: 'even', temper: 'careful', likes: ['hide'], size: 1.0, info: 'Trầm tính, ăn mặc gọn gàng.'},
    linh: {name: 'Thảo Linh', group: 'own', league: 'club', level: 'e', style: 'even', temper: 'calm', likes: ['spin'], size: .95, hand: .87, lady: true, info: 'Tóc dài, tay cơ mềm.'},
    han: {name: 'Ngọc Hân', group: 'own', league: 'club', level: 'e', style: 'guard', temper: 'showy', likes: ['route'], size: .935, hand: .87, lady: true, info: 'Tóc ngang vai, thích điều bi khéo.'}
  };
  const pool = m => m !== 'snooker' && !(m in fixed);
  for (const list of Object.values(cues)) for (const [id, v] of Object.entries(list)) v.id = id;
  globalThis.Catalog = {cues, tables, arenas, balls, plain, people, groups,
    // The table a game is played on, given the player's own.
    table: (mode, own) => pool(mode) ? tables[own] || tables.aileex : fixed[mode],
    pool,
    // Shelves of the shop.
    shelves: {play: cues.play, break: cues.break, jump: cues.jump, table: tables, balls, arena: arenas},
    first: shelf => Object.keys(globalThis.Catalog.shelves[shelf])[0]};
});
