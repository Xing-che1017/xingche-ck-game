// script.js 

document.addEventListener('DOMContentLoaded', () => {

    const MAP_WIDTH = 20;
    const MAP_HEIGHT = 20;
    const CELL_SIZE = 30; // 精準鎖定每個格子 30px
    
    // 地圖類型定義
    const TILE_EMPTY = 0;
    const TILE_WALL = 1;
    const TILE_ARMORY = 2;
    const TILE_DOOR = 3;

    // 言靈字典：定義每個字的能力
    const SKILL_DATA = {
        '火': { name: '火', type: 'attack', damage: 20, description: '朱雀真火', color: '#b33939', cooldown: 1000 },
        '冰': { name: '冰', type: 'control', damage: 5, description: '寒冰凍氣', color: '#4b7bec', cooldown: 2000 },
        '盾': { name: '盾', type: 'defend', damage: 0, description: '不動如山', color: '#a67c52', cooldown: 5000 },
        '雷': { name: '雷', type: 'attack', damage: 40, description: '九天玄雷', color: '#f39c12', cooldown: 3000 },
        '治': { name: '治', type: 'heal', damage: 0, description: '枯木逢春', color: '#264653', cooldown: 8000, heal: 30 },
        '斬': { name: '斬', type: 'attack', damage: 30, description: '快刀斷水', color: '#1d2a46', cooldown: 500, range: 2 },
        '爆': { name: '爆', type: 'attack', damage: 120, description: '雷火震天', color: '#822111', cooldown: 6000, range: 4 },
        '閃': { name: '閃', type: 'utility', damage: 0, description: '縮地成寸', color: '#d4af37', cooldown: 2000 },
        '吸': { name: '吸', type: 'attack', damage: 15, description: '混沌吞噬', color: '#9c0683', cooldown: 3000, range: 5, heal: 10 },
        '光': { name: '光', type: 'attack', damage: 30, description: '浩然正氣', color: '#c2d13b', cooldown: 4000, range: 15 },
        '影': { name: '影', type: 'utility', damage: 0, description: '影遁無形', color: '#2f3542', cooldown: 10000 },
        '縛': { name: '縛', type: 'control', damage: 5, description: '畫地為牢', color: '#214502', cooldown: 8000, range: 5 },
        '炎': { name: '炎', type: 'attack', damage: 10, description: '地火焚身', color: '#e67e22', cooldown: 5000, range: 6 },
        '咒': { name: '咒', type: 'control', damage: 5, description: '禁忌詛咒', color: '#8e44ad', cooldown: 12000, range: 6 },
        '震': { name: '震', type: 'attack', damage: 35, description: '萬地崩裂', color: '#7f8c8d', cooldown: 5000, range: 3 },
        '波': { name: '波', type: 'control', damage: 10, description: '氣震山河', color: '#3dc1d3', cooldown: 2000, range: 6 },
        '引': { name: '引', type: 'control', damage: 5, description: '萬象天引', color: '#1abc9c', cooldown: 3000, range: 8 },
        '連': { name: '連', type: 'attack', damage: 15, description: '連環追跡', color: '#27ae60', cooldown: 4000, range: 10 },
        '導': { name: '導', type: 'control', damage: 10, description: '萬里追蹤', color: '#ff7f50', cooldown: 20000, range: 10 },
        '環': { name: '環', type: 'attack', damage: 15, description: '環天法界', color: '#686de0', cooldown: 6000, range: 4 },
        '獄': { name: '獄', type: 'control', damage: 5, description: '文字牢獄', color: '#2f3542', cooldown: 12000, range: 6 },
        '劍': { name: '劍', type: 'attack', damage: 50, description: '萬劍歸宗', color: '#546e7a', cooldown: 2500, range: 12 },
        '陣': { name: '陣', type: 'attack', damage: 15, description: '五岳封魔', color: '#f1c40f', cooldown: 10000, range: 6 },
        '溯': { name: '溯', type: 'utility', damage: 0, description: '時光回溯', color: '#00d2d3', cooldown: 30000 },
        '祭': { name: '祭', type: 'utility', damage: 0, description: '血祭乾坤', color: '#8e2113', cooldown: 45000 }
    };

    // 遊戲狀態控制
    let gameState = 'PREP'; // PREP (整備), BATTLE (戰鬥)
    let playerStats = {
        hp: 100,
        maxHp: 100,
        lastUsed: [0, 0, 0, 0, 0],
        isInvincible: false, // 隱身/無敵狀態
        isShielded: false,   // 護盾狀態
        isSacrificing: false, // 獻祭傷害翻倍狀態
        lastContactDamageTime: 0 // 上次碰撞受傷時間
    };

    let bossStats = {
        battleStartTime: 0,
        name: '文字魔王',
        hp: 500,
        maxHp: 500,
        active: false,
        pos: { x: 10, y: 5 },
        isStunned: false, // 定身狀態
        isMarked: false,  // 追蹤標記狀態
        isCursed: false,  // 詛咒狀態
        lastMoveTime: 0,
        lastAttackTime: 0,
        aiTimer: null
    };

    // 移動映射表
    const DIRECTION_MAP = {
        'w': { x: 0, y: -1 },
        'a': { x: -1, y: 0 },
        's': { x: 0, y: 1 },
        'd': { x: 1, y: 0 },
        'arrowup': { x: 0, y: -1 },
        'arrowdown': { x: 0, y: 1 },
        'arrowleft': { x: -1, y: 0 },
        'arrowright': { x: 1, y: 0 }
    };

    let mapData = [];
    for (let y = 0; y < MAP_HEIGHT; y++) {
        mapData[y] = [];
        for (let x = 0; x < MAP_WIDTH; x++) {
            if (y === 0 && x >= 9 && x <= 11) {
                mapData[y][x] = TILE_DOOR;
            } else if (x === 0 || x === MAP_WIDTH - 1 || y === 0 || y === MAP_HEIGHT - 1) {
                mapData[y][x] = TILE_WALL;
            } else {
                mapData[y][x] = TILE_EMPTY;
            }
        }
    }

    const armoryPos = { x: 10, y: 5 };
    mapData[armoryPos.y][armoryPos.x] = TILE_ARMORY;

    let playerPos = { x: 10, y: 15 };
    let lastDir = { x: 0, y: -1 }; // 預設朝上
    let isModalOpen = false;
    let equippedSkills = [null, null, null, null, null];

    const mapWrapper = document.getElementById('map-wrapper'); // 抓取外部容器
    const gameMap = document.getElementById('game-map');
    const equipmentModal = document.getElementById('equipment-modal');
    const closeModalBtn = document.getElementById('close-modal');
    const skillSlots = document.querySelectorAll('.active-skill-slot');
    const skillLibrary = document.getElementById('skill-inventory');
    let playerEntity = null;
    let bossEntity = null;
    let playerHealthUI = null;
    let bossHealthUI = null;
    let prepHint = null;

    // 渲染靜態地圖
    function renderMap() {
        gameMap.innerHTML = '';
        
        // 強制確保定位基準點與尺寸，讓提示能精準置中
        mapWrapper.style.position = 'relative';
        mapWrapper.style.width = `${MAP_WIDTH * CELL_SIZE}px`;
        mapWrapper.style.height = `${MAP_HEIGHT * CELL_SIZE}px`;
        
        // 加入宣紙背景質感
        gameMap.style.backgroundColor = '#f4e4bc'; 
        gameMap.style.backgroundImage = 'url("https://www.transparenttextures.com/patterns/handmade-paper.png")';
        gameMap.style.boxShadow = 'inset 0 0 50px rgba(139, 69, 19, 0.15)'; // 淡淡的紙張邊緣陰影

        for (let y = 0; y < MAP_HEIGHT; y++) {
            for (let x = 0; x < MAP_WIDTH; x++) {
                const cell = document.createElement('div');
                cell.classList.add('cell');

                if (mapData[y][x] === TILE_WALL) {
                    cell.classList.add('wall');
                    cell.textContent = '牆';
                } else if (mapData[y][x] === TILE_ARMORY) {
                    // 祭壇本體美術強化
                    cell.classList.add('armory');
                    cell.textContent = '裝';
                    cell.style.backgroundColor = '#5d4037'; // 深木色
                    cell.style.color = '#d4af37';          // 金色字
                    cell.style.border = '3px double #d4af37'; // 雙重金邊
                    cell.style.boxShadow = '0 0 15px rgba(212, 175, 55, 0.6), inset 0 0 10px rgba(0,0,0,0.5)';
                    cell.style.borderRadius = '2px';
                    cell.style.fontWeight = 'bold';
                    cell.style.zIndex = '10';
                } else if (gameState === 'PREP' && Math.abs(x - armoryPos.x) <= 1 && Math.abs(y - armoryPos.y) <= 1) {
                    // 祭壇周邊 3x3 的地基效果
                    cell.style.backgroundColor = 'rgba(93, 64, 55, 0.12)';
                    cell.style.border = 'none'; // 移除格線感
                } else if (mapData[y][x] === TILE_DOOR) {
                    cell.classList.add('door');
                    cell.textContent = '門';
                    cell.style.color = '#2c3e50';
                    cell.style.fontWeight = 'bold';
                }
                
                gameMap.appendChild(cell);
            }
        }
        renderEntities();

        // 處理整備階段的引導文字
        if (gameState === 'PREP') {
            if (!prepHint) {
                prepHint = document.createElement('div');
                prepHint.id = 'prep-hint';
                prepHint.style.cssText = `
                    position: absolute;
                    top: 65%;
                    left: 50%;
                    transform: translate(-50%, -50%);
                    color: #5d4037;
                    font-family: "Noto Serif TC", serif;
                    font-size: 20px;
                    font-weight: bold;
                    text-align: center;
                    z-index: 150;
                    pointer-events: none;
                    line-height: 1.8;
                    opacity: 0.8;
                    width: 100%;
                    text-shadow: 1px 1px 2px rgba(255, 255, 255, 0.5);
                `;
                prepHint.innerHTML = '使用 WASD 移動。<br>走到「裝」按【空白鍵】開啟裝備庫。<br><span style="color: #8e2113;">需裝備言靈方可挑戰魔王。</span>';
                mapWrapper.appendChild(prepHint);
            }
            // 根據選單是否開啟來決定提示文字的顯示
            prepHint.style.display = isModalOpen ? 'none' : 'block';
        } else {
            if (prepHint) {
                prepHint.remove();
                prepHint = null;
            }
        }
    }

    // 渲染所有動態實體 (玩家與 BOSS)
    function renderEntities() {
        if (!playerEntity) {
            playerEntity = document.createElement('div');
            playerEntity.classList.add('player-entity');
            playerEntity.textContent = '我';
            playerEntity.style.position = 'absolute';
            playerEntity.style.top = '0';
            playerEntity.style.left = '0';
            playerEntity.style.width = `${CELL_SIZE}px`; 
            playerEntity.style.height = `${CELL_SIZE}px`;
            playerEntity.style.display = 'flex';
            playerEntity.style.justifyContent = 'center';
            playerEntity.style.alignItems = 'center';
            playerEntity.style.background = 'transparent'; // 強制透明背景
            playerEntity.style.backgroundColor = 'transparent';
            playerEntity.style.border = 'none';     // 移除邊框
            playerEntity.style.boxShadow = 'none';  // 移除任何可能的陰影
            playerEntity.style.zIndex = '200';      // 提高層級，確保在發動「祭」有濾鏡時，仍能高於殘影與特效
            playerEntity.style.fontWeight = 'bold';
            playerEntity.style.color = '#ff4757';   // 玩家初始設定為紅色
            mapWrapper.appendChild(playerEntity);
        }
        updatePlayerPosition();

        if (gameState === 'BATTLE') {
            if (!bossEntity) {
                bossEntity = document.createElement('div');
                bossEntity.classList.add('boss-entity');
                bossEntity.textContent = '魔';
                bossEntity.style.color = '#1a1a1a'; // 墨色
                bossEntity.style.fontSize = '60px';
                bossEntity.style.fontWeight = 'bold';
                bossEntity.style.position = 'absolute';
                bossEntity.style.fontFamily = '"Noto Serif TC", "Songti TC", serif';
                bossEntity.style.top = '0';
                bossEntity.style.left = '0';
                bossEntity.style.width = `${CELL_SIZE * 2}px`; // 魔王佔據 2x2 格子
                bossEntity.style.height = `${CELL_SIZE * 2}px`;
                bossEntity.style.display = 'flex';
                bossEntity.style.justifyContent = 'center';
                bossEntity.style.alignItems = 'center';
                bossEntity.style.zIndex = '100'; // 確保在最上層
                bossEntity.style.transition = 'all 0.3s';
                mapWrapper.appendChild(bossEntity);
            }
            // 強制確保魔王可見（每次渲染都執行，防止屬性遺失）
            bossEntity.style.display = 'flex';
            bossEntity.style.color = '#1a1a1a'; // 墨色
            bossEntity.style.zIndex = '100';
            if (bossStats.hp > 0) {
                bossEntity.style.opacity = '1';
                bossEntity.style.filter = 'none';
                bossEntity.style.visibility = 'visible';
            }
            bossEntity.style.transform = `translate(${bossStats.pos.x * CELL_SIZE}px, ${bossStats.pos.y * CELL_SIZE}px)`;
        } else if (bossEntity) {
            bossEntity.remove();
            bossEntity = null;
        }
    }

    // 更新玩家動畫位置
    function updatePlayerPosition() {
        playerEntity.style.transform = `translate(${playerPos.x * CELL_SIZE}px, ${playerPos.y * CELL_SIZE}px)`;
    }

    // 產生墨跡拖尾效果
    function spawnTrail(x, y) {
        const trail = document.createElement('div');
        trail.textContent = '我';
        trail.style.cssText = `
            position: absolute;
            left: 0; top: 0;
            width: ${CELL_SIZE}px; height: ${CELL_SIZE}px;
            display: flex; justify-content: center; align-items: center;
            transform: translate(${x * CELL_SIZE}px, ${y * CELL_SIZE}px);
            color: rgba(47, 53, 66, 0.4); /* 墨色半透明 */
            font-family: serif;
            font-weight: bold;
            z-index: 90; /* 略低於玩家，高於地圖 */
            pointer-events: none;
            transition: opacity 0.4s ease-out, transform 0.4s ease-out;
        `;
        mapWrapper.appendChild(trail);
        
        // 下一幀觸發淡出與縮小
        requestAnimationFrame(() => {
            trail.style.opacity = '0';
            trail.style.transform = `translate(${x * CELL_SIZE}px, ${y * CELL_SIZE}px) scale(0.7)`;
        });
        
        // 清除 DOM
        setTimeout(() => trail.remove(), 400);
    }

    // 玩家移動判斷
    function handlePlayerMove(dx, dy) {
        if (isModalOpen) return;

        const oldX = playerPos.x;
        const oldY = playerPos.y;
        const newX = playerPos.x + dx;
        const newY = playerPos.y + dy;

        if (newX >= 0 && newX < MAP_WIDTH && newY >= 0 && newY < MAP_HEIGHT) {
            if (mapData[newY][newX] !== TILE_WALL) {
                // 進入門前的檢查：必須裝備至少一個言靈
                if (mapData[newY][newX] === TILE_DOOR) {
                    const hasSkills = equippedSkills.some(s => s !== null);
                    if (!hasSkills) {
                        showDamageNumber(newX, newY, '請先裝備言靈', '#8e2113');
                        return; // 阻止進入
                    }
                }

                spawnTrail(oldX, oldY); // 在移動前產出殘影
                playerPos.x = newX;
                playerPos.y = newY;
                lastDir = { x: dx, y: dy }; // 更新最後移動方向
                
                if (mapData[newY][newX] === TILE_DOOR) {
                    enterArena();
                }
                updatePlayerPosition();
            }
        }
    }

    // 開啟裝備站判定
    function checkArmoryInteraction() {
        if (isModalOpen) {
            toggleModal();
            return;
        }
        
        const distanceX = Math.abs(playerPos.x - armoryPos.x);
        const distanceY = Math.abs(playerPos.y - armoryPos.y);
        const maxDistance = Math.max(distanceX, distanceY);

        if (maxDistance <= 1) { // 九宮格範圍內
            toggleModal();
        }
    }

    function toggleModal() {
        isModalOpen = !isModalOpen;
        const shortcutBar = document.getElementById('skill-slots');
        if (isModalOpen) {
            equipmentModal.classList.remove('hidden');
            equipmentModal.style.zIndex = '3000'; // 確保彈窗在最上層，蓋住所有地圖元素
            // 開啟時，把快捷列移入彈窗內顯示，並放在字庫 (skillLibrary) 的後方
            equipmentModal.appendChild(shortcutBar);
            if (prepHint) prepHint.style.display = 'none'; // 開啟選單時暫時隱藏提示
            mapWrapper.style.transition = 'filter 0.3s ease'; // 設定漸變效果
            mapWrapper.style.filter = 'blur(5px)'; // 套用模糊濾鏡
            renderSkillLibrary(true); // 開啟時強制刷新標題動畫
        } else {
            equipmentModal.classList.add('hidden');
            // 關閉時，將快捷列精準放回地圖容器 (map-wrapper) 的後方
            mapWrapper.after(shortcutBar);
            if (prepHint) prepHint.style.display = 'block'; // 關閉選單後恢復提示
            mapWrapper.style.filter = 'none'; // 移除模糊效果
        }
    }

    // 進入競技場
    function enterArena() {
        gameState = 'BATTLE';
        bossStats.battleStartTime = Date.now(); // 開始計時
        playerPos = { x: 10, y: 17 }; // 傳送到下方開始戰鬥
        bossStats.hp = bossStats.maxHp; // 確保進入時魔王是滿血狀態
        
        // 清空地圖中央，只保留四周牆壁
        for (let y = 0; y < MAP_HEIGHT; y++) {
            for (let x = 0; x < MAP_WIDTH; x++) {
                if (x === 0 || x === MAP_WIDTH - 1 || y === 0 || y === MAP_HEIGHT - 1) {
                    mapData[y][x] = TILE_WALL;
                } else {
                    mapData[y][x] = TILE_EMPTY;
                }
            }
        }
        
        createBossUI();
        renderMap();
        startBossAI();
        console.log("進入競技場，戰鬥開始！");
    }

    // 建立玩家血條 UI
    function createPlayerUI() {
        if (playerHealthUI) return;
        
        // 建立整合容器 (頭像 + 血條)
        const wrapper = document.createElement('div');
        wrapper.id = 'player-ui-wrapper';
        wrapper.style.cssText = `
            position: fixed; top: 20px; left: 20px;
            display: flex; align-items: center; gap: 10px;
            z-index: 2000;
        `;

        // 建立圓形頭像框
        const avatar = document.createElement('div');
        avatar.id = 'player-avatar';
        avatar.textContent = '我';
        avatar.style.cssText = `
            width: 46px; height: 46px; background: #f4e4bc;
            border: 3px double #5d4037; border-radius: 50%;
            display: flex; justify-content: center; align-items: center;
            font-size: 22px; font-weight: bold; color: #1a1a1a;
            font-family: "Noto Serif TC", serif;
            box-shadow: 4px 4px 10px rgba(0,0,0,0.3);
            background-image: url("https://www.transparenttextures.com/patterns/handmade-paper.png");
        `;

        // 建立血條與文字的垂直群組
        const statsGroup = document.createElement('div');
        statsGroup.style.cssText = `
            display: flex; flex-direction: column; gap: 4px;
        `;

        const container = document.createElement('div');
        container.id = 'player-ui';
        container.style.cssText = `
            width: 180px; height: 16px; background: #f4e4bc; 
            border: 2px solid #5d4037; position: relative;
            box-shadow: 2px 2px 5px rgba(0,0,0,0.1);
        `;
        
        const bar = document.createElement('div');
        bar.id = 'player-hp-bar';
        bar.style.cssText = `
            width: 100%; height: 100%; background: #27ae60; 
            transition: width 0.3s, background-color 0.5s;
        `;
        
        const label = document.createElement('div');
        label.textContent = "氣血";
        label.style.cssText = `
            color: #5d4037; font-weight: bold; 
            font-size: 12px; font-family: "Noto Serif TC", serif;
            text-shadow: 1px 1px 0px rgba(244, 228, 188, 0.8);
            padding-left: 2px;
        `;

        container.appendChild(bar);
        statsGroup.appendChild(container);
        statsGroup.appendChild(label);
        wrapper.appendChild(avatar);
        wrapper.appendChild(statsGroup);
        document.body.appendChild(wrapper);
        playerHealthUI = bar;
    }

    // 玩家受傷邏輯
    function damagePlayer(amount) {
        if (gameState !== 'BATTLE' || playerStats.isInvincible || playerStats.isShielded) return; 

        playerStats.hp -= amount;
        showDamageNumber(playerPos.x, playerPos.y, amount, '#ff4757');

        // 更新血條 UI
        if (playerHealthUI) {
            const percent = Math.max(0, (playerStats.hp / playerStats.maxHp) * 100);
            playerHealthUI.style.width = `${percent}%`;
            if (percent < 30) playerHealthUI.style.backgroundColor = '#8e2113'; // 低血量變深紅
        }

        // 受傷閃爍與無敵效果 (0.5秒)
        playerStats.isInvincible = true;
        playerEntity.style.color = '#a4b0be'; // 變為淡灰色，增加虛弱感
        let flickerCount = 0;
        const flickerInterval = setInterval(() => {
            playerEntity.style.opacity = playerEntity.style.opacity === '0.2' ? '1' : '0.2';
            flickerCount++;
            if (flickerCount >= 6) {
                clearInterval(flickerInterval);
                playerEntity.style.opacity = '1';
                playerEntity.style.color = '#ff4757'; // 恢復紅色
                // 只有在非隱身狀態下才解除無敵（避免覆蓋「影」技能）
                if (gameState === 'BATTLE') playerStats.isInvincible = false;
            }
        }, 80);

        // 1. 螢幕震動
        mapWrapper.style.transition = 'none';
        let count = 0;
        const shake = setInterval(() => {
            const dx = (Math.random() - 0.5) * 12;
            const dy = (Math.random() - 0.5) * 12;
            mapWrapper.style.transform = `translate(${dx}px, ${dy}px)`;
            if (++count > 6) {
                clearInterval(shake);
                mapWrapper.style.transform = 'none';
            }
        }, 40);

        // 2. 紅光閃爍效果
        const flash = document.createElement('div');
        flash.style.cssText = `
            position: fixed; top: 0; left: 0; width: 100vw; height: 100vh;
            background: radial-gradient(circle, rgba(255,0,0,0) 30%, rgba(255,0,0,0.3) 100%);
            z-index: 2500; pointer-events: none; opacity: 1; transition: opacity 0.4s ease-out;
        `;
        document.body.appendChild(flash);
        setTimeout(() => {
            flash.style.opacity = '0';
            setTimeout(() => flash.remove(), 400);
        }, 50);

        if (playerStats.hp <= 0) {
            showGameOverScreen();
        }
    }

    // 魔王 AI 行為循環
    function startBossAI() {
        if (bossStats.aiTimer) clearInterval(bossStats.aiTimer);
        
        bossStats.aiTimer = setInterval(() => {
            if (gameState !== 'BATTLE' || bossStats.hp <= 0) {
                clearInterval(bossStats.aiTimer);
                return;
            }

            if (bossStats.isStunned) return; // 被定身時不執行任何動作

            const now = Date.now();

            // 1. 移動邏輯：每隔一段時間向玩家靠攏
            const moveInterval = bossStats.isCursed ? 1200 : 700; // 詛咒會變慢
            if (now - bossStats.lastMoveTime > moveInterval) {
                moveBossTowardsPlayer();
                bossStats.lastMoveTime = now;
            }

            // 2. 遠程攻擊：每 3 秒發射一次言靈
            if (now - bossStats.lastAttackTime > 3000) {
                // 50% 機率發動扇形攻擊，否則發動普通單發
                if (Math.random() > 0.5) {
                    bossShootFanAttack();
                } else {
                    bossShootProjectile();
                }
                bossStats.lastAttackTime = now;
            }

            // 3. 近身碰撞傷害判定
            checkBossContactDamage();

        }, 100);
    }

    function moveBossTowardsPlayer() {
        const dx = playerPos.x > bossStats.pos.x ? 1 : (playerPos.x < bossStats.pos.x ? -1 : 0);
        const dy = playerPos.y > bossStats.pos.y ? 1 : (playerPos.y < bossStats.pos.y ? -1 : 0);

        // 魔王是 2x2，需確保不會撞牆 (邊界為 1 ~ MAP_WIDTH-2)
        const nextX = Math.max(1, Math.min(MAP_WIDTH - 3, bossStats.pos.x + dx));
        const nextY = Math.max(1, Math.min(MAP_HEIGHT - 3, bossStats.pos.y + dy));

        bossStats.pos.x = nextX;
        bossStats.pos.y = nextY;
        renderEntities();
    }

    function checkBossContactDamage() {
        const now = Date.now();
        // 增加冷卻檢查：如果距離上次碰撞受傷不足 500 毫秒，則跳過
        if (now - playerStats.lastContactDamageTime < 500) return;

        // 判定玩家是否在魔王 2x2 範圍內
        if (playerPos.x >= bossStats.pos.x && playerPos.x <= bossStats.pos.x + 1 &&
            playerPos.y >= bossStats.pos.y && playerPos.y <= bossStats.pos.y + 1) {
            damagePlayer(5); // 接觸傷害較低但頻率高
            playerStats.lastContactDamageTime = now; // 更新受傷時間
        }
    }

    function bossShootProjectile() {
        const words = ['死', '怨', '滅', '虛'];
        const word = words[Math.floor(Math.random() * words.length)];
        
        const proj = document.createElement('div');
        proj.textContent = word;
        proj.style.cssText = `
            position: absolute; left: 0; top: 0;
            font-size: 30px; color: #1a1a1a; font-weight: bold; font-family: serif;
            z-index: 150; pointer-events: none;
            transform: translate(${bossStats.pos.x * CELL_SIZE}px, ${bossStats.pos.y * CELL_SIZE}px);
            text-shadow: 0 0 10px rgba(0,0,0,0.5);
            opacity: 1;
        `;
        mapWrapper.appendChild(proj);

        // 鎖定玩家當前位置並發射
        const targetX = playerPos.x;
        const targetY = playerPos.y;

        // 使用微小延遲確保瀏覽器先渲染初始位置，防止動畫「順移」
        setTimeout(() => {
            proj.style.transition = 'transform 1.2s cubic-bezier(0.25, 0.46, 0.45, 0.94), opacity 0.5s';
            proj.style.transform = `translate(${targetX * CELL_SIZE}px, ${targetY * CELL_SIZE}px) rotate(720deg)`;
        }, 20);

        // 碰撞檢查 (在飛行的中途點與終點檢查)
        setTimeout(() => {
            const dist = Math.max(Math.abs(playerPos.x - targetX), Math.abs(playerPos.y - targetY));
            if (dist <= 1) {
                damagePlayer(15);
            }
            proj.style.opacity = '0';
            setTimeout(() => proj.remove(), 500);
        }, 1200); // 縮短至與動畫時間一致
    }

    function bossShootFanAttack() {
        if (!bossEntity) return;

        // 預先計算攻擊參數，供預警線與發射邏輯共用
        const dx = playerPos.x - bossStats.pos.x;
        const dy = playerPos.y - bossStats.pos.y;
        const centerAngle = Math.atan2(dy, dx);
        const dist = Math.sqrt(dx * dx + dy * dy);

        // 血量低於 30% 時變為 5 條，且間距稍微收窄以防覆蓋過廣
        const isEnraged = (bossStats.hp / bossStats.maxHp) <= 0.3;
        const count = isEnraged ? 5 : 3;
        const step = isEnraged ? 0.3 : 0.4; 
        const angles = [];
        for (let i = 0; i < count; i++) {
            angles.push(centerAngle + (i - (count - 1) / 2) * step);
        }

        // 建立三條預警軌跡線
        const warningLines = angles.map(angle => {
            const line = document.createElement('div');
            line.style.cssText = `
                position: absolute;
                left: ${(bossStats.pos.x + 1) * CELL_SIZE}px; 
                top: ${(bossStats.pos.y + 1) * CELL_SIZE}px;
                width: ${dist * CELL_SIZE}px;
                height: 3px;
                background: rgba(255, 71, 87, 0); /* 初始透明 */
                transform-origin: left center;
                transform: rotate(${angle}rad);
                z-index: 60;
                pointer-events: none;
                box-shadow: 0 0 15px rgba(255, 71, 87, 0);
                opacity: 0;
                transition: opacity 0.8s ease-in, background 0.8s ease-in, box-shadow 0.8s ease-in;
            `;
            mapWrapper.appendChild(line);
            
            // 觸發漸變：由透明變深紅
            requestAnimationFrame(() => {
                line.style.opacity = '1';
                line.style.background = 'rgba(142, 33, 19, 0.8)'; // 深紅色
                line.style.boxShadow = '0 0 15px rgba(142, 33, 19, 0.6)';
            });
            return line;
        });

        // 1. 前搖（Telegraph）：變色與劇烈顫抖
        const originalColor = bossEntity.style.color;
        const originalShadow = bossEntity.style.textShadow;
        
        bossEntity.style.color = '#ff4757'; // 亮紅色警告
        bossEntity.style.textShadow = '0 0 25px #ff4757';
        
        let shakeTicks = 0;
        const shakeInterval = setInterval(() => {
            const dx = (Math.random() - 0.5) * 15;
            const dy = (Math.random() - 0.5) * 15;
            bossEntity.style.transform = `translate(${bossStats.pos.x * CELL_SIZE + dx}px, ${bossStats.pos.y * CELL_SIZE + dy}px)`;
            
            if (++shakeTicks >= 20) { // 約 800ms 的前搖
                clearInterval(shakeInterval);
                bossEntity.style.color = originalColor;
                bossEntity.style.textShadow = originalShadow;
                bossEntity.style.transform = `translate(${bossStats.pos.x * CELL_SIZE}px, ${bossStats.pos.y * CELL_SIZE}px)`;
                
                // 移除預警線並執行發射
                warningLines.forEach(line => {
                    line.style.transition = 'opacity 0.2s'; // 發射時快速淡出
                    line.style.opacity = '0';
                    setTimeout(() => line.remove(), 200);
                });
                executeFanFire(angles, dist); 
            }
        }, 40);

        function executeFanFire(angles, dist) {
        const words = ['怨', '恨', '惱', '苦', '嗔'];

        angles.forEach((angle, i) => {
            const word = words[i % words.length];
            const proj = document.createElement('div');
            proj.textContent = word;
            proj.style.cssText = `
                position: absolute; left: 0; top: 0;
                font-size: 30px; color: #8e2113; font-weight: bold; font-family: serif;
                z-index: 150; pointer-events: none;
                transform: translate(${bossStats.pos.x * CELL_SIZE}px, ${bossStats.pos.y * CELL_SIZE}px);
                text-shadow: 0 0 10px rgba(0,0,0,0.5);
                opacity: 1;
            `;
            mapWrapper.appendChild(proj);

            // 計算目標落點 (維持原本與玩家的距離，但角度偏移)
            const targetX = bossStats.pos.x + Math.cos(angle) * dist;
            const targetY = bossStats.pos.y + Math.sin(angle) * dist;

            // 稍微錯開發射時間，讓視覺效果更自然
            setTimeout(() => {
                proj.style.transition = 'transform 1.2s cubic-bezier(0.25, 0.46, 0.45, 0.94), opacity 0.5s';
                proj.style.transform = `translate(${targetX * CELL_SIZE}px, ${targetY * CELL_SIZE}px) rotate(720deg)`;
            }, 20 + i * 30);

            // 碰撞檢查
            setTimeout(() => {
                // 由於是弧形擴散，判定半徑稍微放寬至 1.3 格
                const distToPlayer = Math.sqrt(Math.pow(playerPos.x - targetX, 2) + Math.pow(playerPos.y - targetY, 2));
                if (distToPlayer <= 1.3) {
                    damagePlayer(12); // 扇形攻擊單個字的傷害稍微調低一點
                }
                proj.style.opacity = '0';
                setTimeout(() => proj.remove(), 500);
            }, 1200);
        });
        }
    }

    function createBossUI() {
        if (bossHealthUI) return;
        
        const container = document.createElement('div');
        container.id = 'boss-ui';
        container.style.cssText = `
            position: absolute; top: 10px; left: 50%; transform: translateX(-50%);
            width: 400px; height: 30px; background: #f4e4bc; border: 3px double #5d4037; z-index: 1000;
        `;
        
        const bar = document.createElement('div');
        bar.id = 'boss-hp-bar';
        bar.style.cssText = `
            width: 100%; height: 100%; background: #8e2113; transition: width 0.3s;
        `;
        
        const label = document.createElement('div');
        label.textContent = bossStats.name;
        label.style.cssText = `
            position: absolute; width: 100%; text-align: center; color: white; font-weight: bold; line-height: 30px;
        `;

        container.appendChild(bar);
        container.appendChild(label);
        document.body.appendChild(container);
        bossHealthUI = bar;
    }

    // 處理玩家治療邏輯
    function healPlayer(amount) {
        playerStats.hp = Math.min(playerStats.maxHp, playerStats.hp + amount);
        
        // 更新血條 UI
        if (playerHealthUI) {
            const percent = (playerStats.hp / playerStats.maxHp) * 100;
            playerHealthUI.style.width = `${percent}%`;
            if (percent >= 30) playerHealthUI.style.backgroundColor = '#27ae60'; // 恢復健康色
        }
        showDamageNumber(playerPos.x, playerPos.y, `+${amount}`, '#2ed573');
    }

    // 處理 BOSS 受傷邏輯
    function damageBoss(amount) {
        if (gameState !== 'BATTLE' || bossStats.hp <= 0) return;

        // 如果處於獻祭狀態，傷害翻倍
        if (playerStats.isSacrificing) amount *= 2;

        bossStats.hp = Math.max(0, bossStats.hp - amount);
        
        // 更新血條 UI
        if (bossHealthUI) {
            const percent = (bossStats.hp / bossStats.maxHp) * 100;
            bossHealthUI.style.width = `${percent}%`;
        }

        // 顯示傷害數字跳動
        showDamageNumber(bossStats.pos.x + 0.5, bossStats.pos.y, amount);

        if (bossStats.hp <= 0 && gameState === 'BATTLE') {
            gameState = 'VICTORY';
            console.log("BOSS 被擊敗了！");
            if (bossEntity) bossEntity.style.filter = 'grayscale(1) opacity(1)'; // 保持可見但變灰
            const duration = (Date.now() - bossStats.battleStartTime) / 1000;
            setTimeout(() => showVictoryScreen(duration), 1500);
        }
    }

    // 處理 BOSS 定身邏輯
    function stunBoss(duration) {
        bossStats.isStunned = true;
        if (bossEntity) bossEntity.style.filter = 'drop-shadow(0 0 15px #636e72) contrast(0.5)';
        
        setTimeout(() => {
            bossStats.isStunned = false;
            if (bossEntity && bossStats.hp > 0) bossEntity.style.filter = 'none';
        }, duration);
    }

    // 處理 BOSS 詛咒邏輯
    function curseBoss(duration) {
        bossStats.isCursed = true;
        if (bossEntity) bossEntity.style.filter = 'drop-shadow(0 0 20px #8e44ad) brightness(0.7)';
        
        setTimeout(() => {
            bossStats.isCursed = false;
            if (bossEntity && bossStats.hp > 0 && !bossStats.isStunned) bossEntity.style.filter = 'none';
        }, duration);
    }

    // 處理 BOSS 文字牢獄邏輯
    function trapBoss(duration) {
        bossStats.isStunned = true;
        const bx = bossStats.pos.x;
        const by = bossStats.pos.y;
        const walls = [];

        // 產生 4x4 的圍牆文字 (剛好圍住 2x2 的魔王)
        for (let i = -1; i <= 2; i++) {
            for (let j = -1; j <= 2; j++) {
                if (i === -1 || i === 2 || j === -1 || j === 2) {
                    const wall = createParticle((bx + i) * CELL_SIZE, (by + j) * CELL_SIZE, '獄', '#2f3542', '24px', '0.5s');
                    wall.style.zIndex = '110';
                    walls.push(wall);
                }
            }
        }

        setTimeout(() => {
            bossStats.isStunned = false;
            walls.forEach(w => {
                w.style.opacity = '0';
                setTimeout(() => w.remove(), 500);
            });
        }, duration);
    }

    // 處理 BOSS 標記邏輯 (自動追蹤)
    function markBoss(duration) {
        bossStats.isMarked = true;
        if (bossEntity) {
            bossEntity.style.filter = 'drop-shadow(0 0 20px #ff7f50) contrast(1.2)';
            // 加上一個旋轉的標記視覺
            bossEntity.setAttribute('data-marked', 'true');
        }
        
        setTimeout(() => {
            bossStats.isMarked = false;
            if (bossEntity && bossStats.hp > 0 && !bossStats.isStunned && !bossStats.isCursed) 
                bossEntity.style.filter = 'none';
        }, duration);
    }

    // 顯示結算卷軸
    function showVictoryScreen(durationSeconds) {
        // 注入凱旋波紋動畫樣式
        if (!document.getElementById('victory-ripple-style')) {
            const style = document.createElement('style');
            style.id = 'victory-ripple-style';
            style.innerHTML = `
                @keyframes victory-ripple {
                    0% { transform: translate(-50%, -50%) scale(0.5); opacity: 0; border-width: 4px; }
                    20% { opacity: 0.4; }
                    100% { transform: translate(-50%, -50%) scale(4); opacity: 0; border-width: 1px; }
                }
            `;
            document.head.appendChild(style);
        }

        const overlay = document.createElement('div');
        overlay.style.cssText = `
            position: fixed; top: 0; left: 0; width: 100vw; height: 100vh;
            background: rgba(0,0,0,0.7); z-index: 3000;
            display: flex; justify-content: center; align-items: center;
            opacity: 0; transition: opacity 1s; overflow: hidden;
        `;

        const scroll = document.createElement('div');
        const usedSkills = equippedSkills.filter(s => s).join('、') || '無';
        const minutes = Math.floor(durationSeconds / 60);
        const seconds = Math.floor(durationSeconds % 60);

        scroll.style.cssText = `
            background: #f4e4bc url("https://www.transparenttextures.com/patterns/handmade-paper.png");
            padding: 40px; border-left: 15px solid #5d4037; border-right: 15px solid #5d4037;
            box-shadow: 0 0 50px rgba(0,0,0,0.5); width: 0; overflow: hidden;
            white-space: nowrap; transition: width 1.5s cubic-bezier(0.1, 0.7, 1.0, 0.1);
            text-align: center; font-family: "Noto Serif TC", serif; color: #1a1a1a;
        `;

        scroll.innerHTML = `
            <h1 style="font-size: 48px; margin-bottom: 20px; letter-spacing: 20px; border-bottom: 2px solid #5d4037; padding-bottom: 10px;">凱旋</h1>
            <p style="font-size: 20px; margin: 10px 0;"><strong>討伐耗時：</strong> ${minutes}分 ${seconds}秒</p>
            <p style="font-size: 20px; margin: 10px 0;"><strong>言靈搭配：</strong> ${usedSkills}</p>
            <button id="victory-restart-btn" style="margin-top: 30px; padding: 10px 30px; background: #5d4037; color: #f4e4bc; border: none; cursor: pointer; font-family: serif; font-size: 18px;">回歸塵世</button>
        `;

        const returnBtn = scroll.querySelector('#victory-restart-btn');
        returnBtn.onclick = () => {
            // 建立金色暈開特效
            const goldSplash = document.createElement('div');
            goldSplash.style.cssText = `
                position: fixed; top: 50%; left: 50%;
                width: 0; height: 0; background: #d4af37;
                border-radius: 50%; transform: translate(-50%, -50%);
                transition: width 1.2s cubic-bezier(0.4, 0, 0.2, 1), 
                            height 1.2s cubic-bezier(0.4, 0, 0.2, 1), 
                            filter 1.2s;
                filter: blur(60px); z-index: 4000; pointer-events: none;
                opacity: 1;
            `;
            document.body.appendChild(goldSplash);
            
            requestAnimationFrame(() => {
                goldSplash.style.width = '250vw';
                goldSplash.style.height = '250vw';
                overlay.style.transition = 'opacity 0.8s';
                overlay.style.opacity = '0';
            });
            
            setTimeout(() => location.reload(), 1100);
        };

        overlay.appendChild(scroll);
        document.body.appendChild(overlay);

        // 動畫啟動
        requestAnimationFrame(() => {
            overlay.style.opacity = '1';
            setTimeout(() => {
                scroll.style.width = '600px';
            }, 500);
        });

        // 啟動淡金色波紋產生器
        const rippleInterval = setInterval(() => {
            if (gameState !== 'VICTORY') {
                clearInterval(rippleInterval);
                return;
            }
            const ripple = document.createElement('div');
            ripple.style.cssText = `
                position: absolute; top: 50%; left: 50%;
                width: 300px; height: 300px;
                border: 2px solid #d4af37; border-radius: 50%;
                pointer-events: none; z-index: 2999;
                box-shadow: 0 0 20px #d4af37, inset 0 0 10px #d4af37;
                animation: victory-ripple 5s cubic-bezier(0.2, 0.8, 0.2, 1) forwards;
            `;
            overlay.appendChild(ripple);
            setTimeout(() => ripple.remove(), 5000);
        }, 1200);

        // 啟動金粉粒子產生器：從波紋中心緩緩落下
        const dustInterval = setInterval(() => {
            if (gameState !== 'VICTORY') {
                clearInterval(dustInterval);
                return;
            }
            const dust = document.createElement('div');
            const size = 2 + Math.random() * 4;
            // 從中心點隨機散佈起始位置
            const startOffsetX = (Math.random() - 0.5) * 150;
            const startOffsetY = (Math.random() - 0.5) * 100;
            
            dust.style.cssText = `
                position: absolute; top: 50%; left: 50%;
                width: ${size}px; height: ${size}px;
                background: #f1c40f; border-radius: 50%;
                pointer-events: none; z-index: 3001; /* 位於波紋之上 */
                box-shadow: 0 0 10px #d4af37;
                transform: translate(-50%, -50%) translate(${startOffsetX}px, ${startOffsetY}px);
                transition: transform 4s cubic-bezier(0.1, 0.2, 0.3, 1), opacity 4s ease-out;
            `;
            overlay.appendChild(dust);
            
            requestAnimationFrame(() => {
                const fallDist = 300 + Math.random() * 400; // 向下飄落距離
                const drift = (Math.random() - 0.5) * 250;  // 左右飄移
                dust.style.transform = `translate(-50%, -50%) translate(${startOffsetX + drift}px, ${startOffsetY + fallDist}px)`;
                dust.style.opacity = '0';
            });
            
            setTimeout(() => dust.remove(), 4000);
        }, 150);
    }

    // 顯示失敗卷軸
    function showGameOverScreen() {
        if (document.getElementById('game-over-overlay')) return; // 防止重複觸發

        gameState = 'DEFEAT';
        const durationSeconds = Math.floor((Date.now() - bossStats.battleStartTime) / 1000);
        const minutes = Math.floor(durationSeconds / 60);
        const seconds = durationSeconds % 60;

        const overlay = document.createElement('div');
        overlay.id = 'game-over-overlay';
        overlay.style.cssText = `
            position: fixed; top: 0; left: 0; width: 100vw; height: 100vh;
            background: rgba(0,0,0,0); z-index: 3000;
            display: flex; justify-content: center; align-items: center;
            transition: background 2s ease-in-out;
        `;

        const scroll = document.createElement('div');
        scroll.style.cssText = `
            background: #dcdde1 url("https://www.transparenttextures.com/patterns/handmade-paper.png");
            padding: 40px; border-left: 15px solid #2f3542; border-right: 15px solid #2f3542;
            box-shadow: 0 0 50px rgba(0,0,0,0.8); width: 0; overflow: hidden;
            white-space: nowrap; transition: width 1.5s cubic-bezier(0.1, 0.7, 1.0, 0.1);
            text-align: center; font-family: "Noto Serif TC", serif; color: #1a1a1a;
        `;

        scroll.innerHTML = `
            <h1 style="font-size: 48px; margin-bottom: 20px; letter-spacing: 20px; border-bottom: 2px solid #2f3542; padding-bottom: 10px; color: #8e2113;">寂滅</h1>
            <p style="font-size: 20px; margin: 10px 0;">身形俱滅，神識回歸塵世...</p>
            <p style="font-size: 18px; margin: 10px 0; color: #5d6472; font-style: italic;">於墨色侵蝕中掙扎了 ${minutes}分 ${seconds}秒</p>
            <button id="restart-btn" style="margin-top: 30px; padding: 10px 30px; background: #2f3542; color: #f4e4bc; border: none; cursor: pointer; font-family: serif; font-size: 18px;">重啟征途</button>
        `;

        const restartBtn = scroll.querySelector('#restart-btn');
        restartBtn.onclick = () => {
            // 建立墨跡暈開特效
            const inkSplash = document.createElement('div');
            inkSplash.style.cssText = `
                position: fixed; top: 50%; left: 50%;
                width: 0; height: 0; background: #000;
                border-radius: 50%; transform: translate(-50%, -50%);
                transition: width 1.2s cubic-bezier(0.4, 0, 0.2, 1), 
                            height 1.2s cubic-bezier(0.4, 0, 0.2, 1), 
                            filter 1.2s;
                filter: blur(60px); z-index: 4000; pointer-events: none;
                opacity: 1;
            `;
            document.body.appendChild(inkSplash);
            
            requestAnimationFrame(() => {
                inkSplash.style.width = '250vw';
                inkSplash.style.height = '250vw';
                overlay.style.transition = 'opacity 0.8s';
                overlay.style.opacity = '0';
            });
            
            setTimeout(() => location.reload(), 1100);
        };

        overlay.appendChild(scroll);
        document.body.appendChild(overlay);

        requestAnimationFrame(() => {
            // 漸變為極深色且帶有一點暗紅色的濾鏡感
            overlay.style.background = 'radial-gradient(circle, rgba(40, 0, 0, 0.4) 0%, rgba(0, 0, 0, 0.95) 100%)';
            setTimeout(() => {
                scroll.style.width = '500px';
            }, 500);
        });

        // 新增：黑煙粒子特效
        const smokeInterval = setInterval(() => {
            if (gameState !== 'DEFEAT') {
                clearInterval(smokeInterval);
                return;
            }
            const p = document.createElement('div');
            const size = 20 + Math.random() * 40;
            p.style.cssText = `
                position: absolute; bottom: -50px; left: ${Math.random() * 100}vw;
                width: ${size}px; height: ${size}px; background: rgba(0, 0, 0, 0.4);
                filter: blur(15px); border-radius: 50%; pointer-events: none;
                transition: transform 5s ease-out, opacity 5s; z-index: 2999;
            `;
            overlay.appendChild(p);
            requestAnimationFrame(() => {
                p.style.transform = `translateY(-120vh) translateX(${(Math.random() - 0.5) * 200}px)`;
                p.style.opacity = '0';
            });
            setTimeout(() => p.remove(), 5000);
        }, 200);
    }

    // 顯示傷害數字特效
    function showDamageNumber(x, y, amount, customColor = '#2f3542') {
        const dmg = document.createElement('div');
        dmg.textContent = typeof amount === 'number' ? `-${amount}` : amount;
        dmg.style.cssText = `
            position: absolute; left: ${x * CELL_SIZE}px; top: ${y * CELL_SIZE}px;
            color: ${customColor}; font-size: 28px; font-weight: bold; pointer-events: none;
            z-index: 200; transition: all 0.8s ease-out; font-family: serif;
        `;
        mapWrapper.appendChild(dmg);

        requestAnimationFrame(() => {
            dmg.style.transform = 'translateY(-50px)';
            dmg.style.opacity = '0';
        });
        setTimeout(() => dmg.remove(), 800);
    }

    // 按鍵監聽
    document.addEventListener('keydown', (e) => {
        const key = e.key.toLowerCase();

        if (DIRECTION_MAP[key]) {
            const { x, y } = DIRECTION_MAP[key];
            handlePlayerMove(x, y);
        } else if (key === ' ' || key === 'Enter') {
            checkArmoryInteraction();
        } else if (['1', '2', '3', '4', '5'].includes(key)) {
            const index = parseInt(key) - 1;
            useSkill(index);
        }
    });

    // 釋放技能邏輯
    function useSkill(index) {
        const skillId = equippedSkills[index];
        if (!skillId) return;

        const skill = SKILL_DATA[skillId];
        const now = Date.now();

        if (now - playerStats.lastUsed[index] < skill.cooldown) {
            console.log(`${skill.name} 冷卻中...`);
            return;
        }

        console.log(`釋放技能：${skill.name}！效果：${skill.description}`);
        playerStats.lastUsed[index] = now;

        // 處理「閃」的位移邏輯
        if (skill.name === '閃') {
            const jump = 4;
            const newX = Math.max(1, Math.min(MAP_WIDTH - 2, playerPos.x + lastDir.x * jump));
            const newY = Math.max(1, Math.min(MAP_HEIGHT - 2, playerPos.y + lastDir.y * jump));
            
            if (mapData[newY][newX] !== TILE_WALL) {
                playerPos.x = newX;
                playerPos.y = newY;
                updatePlayerPosition();
            }
        } else if (skill.name === '盾') {
            // 護盾邏輯：持續 3 秒
            playerStats.isShielded = true;
            playerEntity.style.filter = `drop-shadow(0 0 10px ${skill.color})`; 
            
            setTimeout(() => {
                playerStats.isShielded = false;
                if (!playerStats.isInvincible) playerEntity.style.filter = 'none';
            }, 3000);
        } else if (skill.name === '影') {
            // 隱身邏輯
            playerStats.isInvincible = true;
            playerEntity.style.opacity = '0.3'; // 視覺上變透明
            
            setTimeout(() => {
                playerStats.isInvincible = false;
                playerEntity.style.opacity = '1'; // 恢復原狀
            }, 3000);
        }
        
        spawnSkillEffect(skill);
    }

    // 產生粒子特效的輔助函式
    function createParticle(x, y, text, color, size = '24px', duration = '0.5s') {
        const p = document.createElement('div');
        p.textContent = text;
        p.style.cssText = `
            position: absolute; left: ${x}px; top: ${y}px; font-family: serif;
            color: ${color}; font-size: ${size}; font-weight: bold;
            pointer-events: none; z-index: 100; transition: all ${duration} ease-out;
            text-shadow: 0 0 5px ${color}55;
        `; // 降低發光感，改用柔和陰影
        mapWrapper.appendChild(p);
        return p;
    }

    // 獨立碰撞檢查邏輯
    function checkHit(skill) {
        if (skill.name === '震') {
            const r = skill.range || 3;
            const bx = bossStats.pos.x;
            const by = bossStats.pos.y;
            // 判定 BOSS (2x2) 是否在以玩家為中心的 (2r+1) 區域內
            const inRange = (bx >= playerPos.x - r - 1 && bx <= playerPos.x + r &&
                             by >= playerPos.y - r - 1 && by <= playerPos.y + r);
            if (inRange) damageBoss(skill.damage);
            return;
        }

        // 如果有追蹤標記，近戰以外的技能自動命中判定
        if (bossStats.isMarked && !['斬', '震', '環'].includes(skill.name)) {
            damageBoss(skill.damage);
            if (skill.heal) healPlayer(skill.heal);
            return;
        }

        const range = skill.range || 5;
        for (let i = 1; i <= range; i++) {
            const checkX = playerPos.x + lastDir.x * i;
            const checkY = playerPos.y + lastDir.y * i;
            // 判斷是否擊中 BOSS (2x2 判定)
            if (checkX >= bossStats.pos.x && checkX <= bossStats.pos.x + 1 &&
                checkY >= bossStats.pos.y && checkY <= bossStats.pos.y + 1) {
                // 移除額外的延遲，讓命中判定更精準
                // setTimeout(() => {
                    if (skill.name === '獄') trapBoss(5000); // 困住 5 秒
                    if (skill.name === '導') markBoss(15000); // 標記 15 秒
                    if (skill.name === '咒') curseBoss(5000); // 詛咒持續 5 秒
                    if (skill.name === '縛') stunBoss(2000);
                    if (skill.name === '冰') {
                        stunBoss(2000); // 冰凍同時附帶定身效果
                        // 1. 產生冰晶碎裂特效
                        for (let j = 0; j < 10; j++) {
                            const shard = createParticle(checkX * CELL_SIZE, checkY * CELL_SIZE, '❄', skill.color, '16px', '0.6s');
                            const angle = Math.random() * Math.PI * 2;
                            const dist = 30 + Math.random() * 50;
                            requestAnimationFrame(() => {
                                shard.style.transform = `translate(${Math.cos(angle) * dist}px, ${Math.sin(angle) * dist}px) rotate(${Math.random() * 360}deg)`;
                                shard.style.opacity = '0';
                            });
                            setTimeout(() => shard.remove(), 600);
                        }
                        // 2. BOSS 變藍色 (凍結視覺)
                        if (bossEntity) {
                            bossEntity.style.transition = 'color 0.3s, filter 0.3s';
                            bossEntity.style.color = '#4b7bec'; // 冰藍色
                            bossEntity.style.filter = 'drop-shadow(0 0 15px #4b7bec) brightness(1.2)';
                            setTimeout(() => {
                                if (bossEntity && bossStats.hp > 0) {
                                    bossEntity.style.color = '#1a1a1a'; // 恢復墨色
                                    bossEntity.style.filter = 'none';
                                }
                            }, 2000);
                        }
                    }
                    damageBoss(skill.damage);
                    if (skill.name === '波') {
                        // 擊退邏輯：將 BOSS 朝玩家面對的方向推動
                        const pushDist = 2;
                        for (let j = 0; j < pushDist; j++) {
                            const nx = bossStats.pos.x + lastDir.x;
                            const ny = bossStats.pos.y + lastDir.y;
                            // 邊界判定 (考慮魔王是 2x2)
                            if (nx >= 1 && nx <= MAP_WIDTH - 3 && ny >= 1 && ny <= MAP_HEIGHT - 3) {
                                bossStats.pos.x = nx;
                                bossStats.pos.y = ny;
                            }
                        }
                        renderEntities(); // 立即更新魔王位置
                    }
                    if (skill.name === '引') {
                        // 牽引邏輯：將 BOSS 朝玩家位置拉動
                        const pullDist = 3;
                        for (let j = 0; j < pullDist; j++) {
                            const dx = playerPos.x > bossStats.pos.x ? 1 : (playerPos.x < bossStats.pos.x ? -1 : 0);
                            const dy = playerPos.y > bossStats.pos.y ? 1 : (playerPos.y < bossStats.pos.y ? -1 : 0);
                            const nx = bossStats.pos.x + dx;
                            const ny = bossStats.pos.y + dy;
                            // 邊界判定
                            if (nx >= 1 && nx <= MAP_WIDTH - 3 && ny >= 1 && ny <= MAP_HEIGHT - 3) {
                                bossStats.pos.x = nx;
                                bossStats.pos.y = ny;
                            }
                        }
                        renderEntities(); // 立即更新魔王位置
                    }
                    if (skill.heal) healPlayer(skill.heal);
                // }, i * 50);
                break;
            }
        }
    }

    function spawnSkillEffect(skill) {
        const startX = playerPos.x * CELL_SIZE;
        const startY = playerPos.y * CELL_SIZE;

        if (skill.name === '雷') {
            // 1. 螢幕閃爍效果
            const flash = document.createElement('div');
            flash.style.cssText = `
                position: fixed; top: 0; left: 0; width: 100vw; height: 100vh;
                background: white; opacity: 0.3; z-index: 2000; pointer-events: none;
                transition: opacity 0.2s ease-out;
            `;
            document.body.appendChild(flash);
            setTimeout(() => {
                flash.style.opacity = '0';
                setTimeout(() => flash.remove(), 200);
            }, 50);

            // 2. 多道落雷降下
            damageBoss(skill.damage); // 瞬間造成傷害
            for (let i = 0; i < 12; i++) {
                setTimeout(() => {
                    const targetX = Math.random() * (MAP_WIDTH * CELL_SIZE);
                    const targetY = Math.random() * (MAP_HEIGHT * CELL_SIZE);
                    
                    // 從上方 100px 處降下
                    const bolt = createParticle(targetX, targetY - 100, '雷', skill.color, '45px', '0.15s');
                    bolt.style.opacity = '0';
                    bolt.style.filter = 'blur(1px)';
                    
                    requestAnimationFrame(() => {
                        bolt.style.transform = 'translateY(100px) scaleY(1.5)';
                        bolt.style.opacity = '1';
                    });

                    setTimeout(() => {
                        bolt.style.opacity = '0';
                        setTimeout(() => bolt.remove(), 150);
                    }, 150);
                }, i * 60);
            }
        } else if (skill.name === '火') {
            for (let i = 0; i < 3; i++) {
                setTimeout(() => {
                    const fire = createParticle(startX, startY, '火', skill.color);
                    const range = skill.range || 5;
                    // 若標記中，目標改為魔王位置
                    const tx = bossStats.isMarked ? 
                        (bossStats.pos.x + 0.5) * CELL_SIZE : 
                        startX + lastDir.x * range * CELL_SIZE;
                    const ty = bossStats.isMarked ? 
                        (bossStats.pos.y + 0.5) * CELL_SIZE : 
                        startY + lastDir.y * range * CELL_SIZE;
                    requestAnimationFrame(() => {
                        fire.style.transform = `translate(${tx - startX}px, ${ty - startY}px) scale(${1.5 - i * 0.2})`;
                        fire.style.opacity = '0';
                    });
                    setTimeout(() => fire.remove(), 500);
                }, i * 150);
            }
            checkHit(skill);
        } else if (skill.name === '爆') {
            const range = skill.range || 4;
            const targetX = bossStats.isMarked ? 
                (bossStats.pos.x + 0.5) * CELL_SIZE : 
                startX + lastDir.x * range * CELL_SIZE;
            const targetY = bossStats.isMarked ? 
                (bossStats.pos.y + 0.5) * CELL_SIZE : 
                startY + lastDir.y * range * CELL_SIZE;
            const missile = createParticle(startX, startY, '爆', skill.color, '20px', '0.3s');
            requestAnimationFrame(() => {
                missile.style.transform = `translate(${targetX - startX}px, ${targetY - startY}px)`;
            });
            setTimeout(() => {
                missile.remove();
                for (let i = 0; i < 8; i++) {
                    const angle = (i * Math.PI * 2) / 8;
                    const part = createParticle(targetX, targetY, '碎', skill.color, '18px', '0.4s');
                    requestAnimationFrame(() => {
                        part.style.transform = `translate(${Math.cos(angle) * 60}px, ${Math.sin(angle) * 60}px) rotate(360deg)`;
                        part.style.opacity = '0';
                    });
                    setTimeout(() => part.remove(), 400);
                }
                checkHit(skill);
            }, 300);
        } else if (skill.name === '斬') {
            const slash = createParticle(startX + lastDir.x * 20, startY + lastDir.y * 20, '斬', skill.color, '50px', '0.2s');
            slash.style.transform = `scale(2) rotate(${lastDir.x !== 0 ? '90deg' : '0deg'})`;
            setTimeout(() => {
                slash.style.opacity = '0';
                setTimeout(() => slash.remove(), 200);
            }, 100);
            checkHit(skill);
        } else if (skill.name === '光') {
            const range = 15;
            let angle = '180deg';
            let offsetX = 0;
            let offsetY = 0;

            // 根據方向決定角度與位移起點
            if (lastDir.x === 1) { // 右
                angle = '90deg';
            } else if (lastDir.x === -1) { // 左
                angle = '270deg';
                offsetX = -(range - 1) * CELL_SIZE;
            } else if (lastDir.y === -1) { // 上
                angle = '0deg';
                offsetY = -(range - 1) * CELL_SIZE;
            } else { // 下 (lastDir.y === 1)
                angle = '180deg';
            }

            const beam = createParticle(startX + offsetX, startY + offsetY, '', skill.color, '30px', '0.4s');
            beam.style.width = lastDir.x !== 0 ? `${range * CELL_SIZE}px` : `${CELL_SIZE}px`;
            beam.style.height = lastDir.y !== 0 ? `${range * CELL_SIZE}px` : `${CELL_SIZE}px`;
            beam.style.background = `linear-gradient(${angle}, ${skill.color}, transparent)`;
            
            setTimeout(() => {
                beam.style.opacity = '0';
                setTimeout(() => beam.remove(), 400);
            }, 200);
            checkHit(skill);
        } else if (skill.type === 'heal') {
            for (let i = 0; i < 5; i++) {
                setTimeout(() => {
                    const p = createParticle(startX + (Math.random() - 0.5) * 40, startY, '治', skill.color, '16px', '0.8s');
                    requestAnimationFrame(() => {
                        p.style.transform = 'translateY(-60px)';
                        p.style.opacity = '0';
                    });
                    setTimeout(() => p.remove(), 800);
                }, i * 100);
            }
            healPlayer(skill.heal || 30); // 修正：執行實際的治療邏輯
        } else if (skill.name === '冰') {
            const ice = createParticle(startX, startY, '冰', skill.color, '24px', '0.5s');
            const tx = bossStats.isMarked ? 
                (bossStats.pos.x + 0.5) * CELL_SIZE : 
                startX + lastDir.x * 5 * CELL_SIZE;
            const ty = bossStats.isMarked ? 
                (bossStats.pos.y + 0.5) * CELL_SIZE : 
                startY + lastDir.y * 5 * CELL_SIZE;
            requestAnimationFrame(() => {
                ice.style.transform = `translate(${tx - startX}px, ${ty - startY}px) rotate(720deg)`;
                ice.style.opacity = '0.5';
            });
            setTimeout(() => {
                ice.remove();
                checkHit(skill);
            }, 500);
        } else if (skill.type === 'defend') {
            // 建立旋轉盾牌容器
            const shieldContainer = document.createElement('div');
            shieldContainer.style.cssText = `
                position: absolute; top: 0; left: 0; width: 100%; height: 100%;
                pointer-events: none; z-index: 50; 
                animation: shield-rotate 4s linear infinite;
            `;
            
            // 注入旋轉動畫
            if (!document.getElementById('shield-style')) {
                const style = document.createElement('style');
                style.id = 'shield-style';
                style.innerHTML = `@keyframes shield-rotate { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }`;
                document.head.appendChild(style);
            }

            // 產生 6 個圍繞玩家的 "盾" 字
            for (let i = 0; i < 6; i++) {
                const part = document.createElement('div');
                part.textContent = '盾';
                const angle = (i * 60) * (Math.PI / 180);
                const radius = 45; // 旋轉半徑
                part.style.cssText = `
                    position: absolute; left: 50%; top: 50%;
                    transform: translate(-50%, -50%) translate(${Math.cos(angle) * radius}px, ${Math.sin(angle) * radius}px);
                    color: ${skill.color}; font-size: 16px; font-weight: bold; opacity: 0.8;
                `;
                shieldContainer.appendChild(part);
            }

            playerEntity.appendChild(shieldContainer);

            // 3 秒後自動消失
            setTimeout(() => {
                shieldContainer.style.transition = 'opacity 0.5s';
                shieldContainer.style.opacity = '0';
                setTimeout(() => shieldContainer.remove(), 500);
            }, 3000);
        } else if (skill.name === '閃') {
             const effect = createParticle(startX, startY, '閃', skill.color, '24px', '1.5s');
             setTimeout(() => {
                effect.style.opacity = '0';
                effect.style.transform = 'scale(1.5)';
                setTimeout(() => effect.remove(), 500);
            }, 1000);
        } else if (skill.name === '影') {
             const effect = createParticle(startX, startY, '影', skill.color, '40px', '1s');
             effect.style.borderRadius = '50%';
             effect.style.background = `radial-gradient(circle, ${skill.color}88, transparent)`;
             requestAnimationFrame(() => {
                effect.style.transform = 'scale(2.5)';
                effect.style.opacity = '0';
            });
            setTimeout(() => effect.remove(), 1000);
        } else if (skill.name === '縛') {
            const effect = createParticle(startX, startY, '縛', skill.color, '30px', '0.4s');
            const range = skill.range || 5;
            const tx = bossStats.isMarked ? 
                (bossStats.pos.x + 0.5) * CELL_SIZE : 
                startX + lastDir.x * range * CELL_SIZE;
            const ty = bossStats.isMarked ? 
                (bossStats.pos.y + 0.5) * CELL_SIZE : 
                startY + lastDir.y * range * CELL_SIZE;
            requestAnimationFrame(() => {
                effect.style.transform = `translate(${tx - startX}px, ${ty - startY}px) rotate(180deg)`;
            });
            setTimeout(() => {
                effect.style.opacity = '0';
                setTimeout(() => effect.remove(), 400);
            }, 400);
            checkHit(skill);
        } else if (skill.name === '閃') {
             const effect = createParticle(startX, startY, '閃', skill.color, '24px', '1.5s');
             effect.style.zIndex = '60'; // 放在玩家與 BOSS 下方
             setTimeout(() => {
                effect.style.opacity = '0';
                effect.style.transform = 'scale(1.5)';
                setTimeout(() => effect.remove(), 500);
            }, 1000);
        } else if (skill.name === '炎') {
            const range = skill.range || 6;
            let hitX = playerPos.x + lastDir.x * range;
            let hitY = playerPos.y + lastDir.y * range;
            if (bossStats.isMarked) { hitX = bossStats.pos.x; hitY = bossStats.pos.y; }
            // 尋找飛行路徑上第一個撞到的目標或終點
            for (let i = 1; i <= range; i++) {
                const cx = playerPos.x + lastDir.x * i;
                const cy = playerPos.y + lastDir.y * i;
                if (cx >= bossStats.pos.x && cx <= bossStats.pos.x + 1 &&
                    cy >= bossStats.pos.y && cy <= bossStats.pos.y + 1) {
                    hitX = cx;
                    hitY = cy;
                    break;
                }
            }

            // 1. 產生飛行物 (zIndex 較高以便看見)
            const missile = createParticle(startX, startY, '炎', skill.color, '24px', '0.3s');
            missile.style.zIndex = '110';
            requestAnimationFrame(() => {
                missile.style.transform = `translate(${(hitX - playerPos.x) * CELL_SIZE}px, ${(hitY - playerPos.y) * CELL_SIZE}px)`;
            });

            setTimeout(() => {
                missile.remove();
                // 2. 展開 3x3 燃燒區 (zIndex 較低)
                const fires = [];
                for (let dy = -1; dy <= 1; dy++) {
                    for (let dx = -1; dx <= 1; dx++) {
                        const f = createParticle((hitX + dx) * CELL_SIZE, (hitY + dy) * CELL_SIZE, '炎', skill.color, '26px', '3s');
                        f.style.zIndex = '60';
                        f.style.opacity = '0.8';
                        fires.push(f);
                    }
                }

                // 3. 持續傷害邏輯
                let ticks = 0;
                const timer = setInterval(() => {
                    const bx = bossStats.pos.x;
                    const by = bossStats.pos.y;
                    // 判定 BOSS (2x2) 是否與 3x3 火場有重疊
                    const inZone = (bx >= hitX - 2 && bx <= hitX + 1 && by >= hitY - 2 && by <= hitY + 1);

                    if (inZone && bossStats.hp > 0) damageBoss(skill.damage);
                    if (++ticks >= 6) {
                        clearInterval(timer);
                        fires.forEach(f => {
                            f.style.opacity = '0';
                            setTimeout(() => f.remove(), 500);
                        });
                    }
                }, 500);
            }, 300);
        } else if (skill.name === '咒') {
            const range = skill.range || 6;
            let hitX = playerPos.x + lastDir.x * range;
            let hitY = playerPos.y + lastDir.y * range;
            if (bossStats.isMarked) { hitX = bossStats.pos.x; hitY = bossStats.pos.y; }

            for (let i = 1; i <= range; i++) {
                const cx = playerPos.x + lastDir.x * i;
                const cy = playerPos.y + lastDir.y * i;
                if (cx >= bossStats.pos.x && cx <= bossStats.pos.x + 1 &&
                    cy >= bossStats.pos.y && cy <= bossStats.pos.y + 1) {
                    hitX = cx;
                    hitY = cy;
                    break;
                }
            }

            const curse = createParticle(startX, startY, '咒', skill.color, '28px', '0.4s');
            curse.style.zIndex = '110';
            requestAnimationFrame(() => {
                curse.style.transform = `translate(${(hitX - playerPos.x) * CELL_SIZE}px, ${(hitY - playerPos.y) * CELL_SIZE}px) rotate(-360deg)`;
            });
            setTimeout(() => {
                curse.remove();
                checkHit(skill);
            }, 300); // 縮短延遲以匹配動畫時間
        } else if (skill.name === '震') {
            // 1. 螢幕抖動效果
            mapWrapper.style.transition = 'none';
            const shakeInt = setInterval(() => {
                mapWrapper.style.transform = `translate(${(Math.random()-0.5)*10}px, ${(Math.random()-0.5)*10}px)`;
            }, 50);
            setTimeout(() => {
                clearInterval(shakeInt);
                mapWrapper.style.transform = 'none';
            }, 300);

            // 2. 圓形擴散特效
            for (let i = 0; i < 16; i++) {
                const angle = (i * Math.PI * 2) / 16;
                const shard = createParticle(startX, startY, '碎', skill.color, '18px', '0.6s');
                shard.style.zIndex = '60'; // 地面層級
                
                requestAnimationFrame(() => {
                    const dist = (skill.range || 3) * CELL_SIZE;
                    shard.style.transform = `translate(${Math.cos(angle) * dist}px, ${Math.sin(angle) * dist}px) rotate(${Math.random() * 360}deg)`;
                    shard.style.opacity = '0';
                });
                setTimeout(() => shard.remove(), 600);
            }
            
            // 中央震源字樣
            const center = createParticle(startX, startY, '震', skill.color, '40px', '0.5s');
            setTimeout(() => center.remove(), 500);
            
            checkHit(skill);
        } else if (skill.name === '波') {
            const range = skill.range || 6;
            const offsets = [-1, 0, 1]; // 產生相連三格的寬度
            offsets.forEach(off => {
                // 計算垂直於移動方向的偏移 (旋轉 90 度)
                const offsetX = -lastDir.y * off * CELL_SIZE;
                const offsetY = lastDir.x * off * CELL_SIZE;
                
                const p = createParticle(startX + offsetX, startY + offsetY, '波', skill.color, '32px', '0.5s');
                p.style.zIndex = '110';
                requestAnimationFrame(() => {
                    p.style.transform = `translate(${lastDir.x * range * CELL_SIZE}px, ${lastDir.y * range * CELL_SIZE}px)`;
                    p.style.opacity = '0';
                });
                setTimeout(() => p.remove(), 500);
            });
            checkHit(skill);
        } else if (skill.name === '引') {
            const range = skill.range || 8;
            const effect = createParticle(startX, startY, '引', skill.color, '32px', '0.4s');
            const tx = bossStats.isMarked ? 
                (bossStats.pos.x + 0.5) * CELL_SIZE : 
                startX + lastDir.x * range * CELL_SIZE;
            const ty = bossStats.isMarked ? 
                (bossStats.pos.y + 0.5) * CELL_SIZE : 
                startY + lastDir.y * range * CELL_SIZE;
            
            requestAnimationFrame(() => {
                effect.style.transform = `translate(${tx - startX}px, ${ty - startY}px)`;
            });
            
            setTimeout(() => {
                // 視覺回彈：拉回來的動畫感
                effect.style.transition = 'all 0.3s ease-in';
                effect.style.transform = `translate(0px, 0px) scale(0.5)`;
                effect.style.opacity = '0';
                setTimeout(() => effect.remove(), 300);
                checkHit(skill);
            }, 400);
        } else if (skill.name === '連') {
            // 連續發射三枚子彈
            for (let i = 0; i < 3; i++) {
                setTimeout(() => {
                    if (gameState !== 'BATTLE') return;

                    const bullet = createParticle(startX, startY, '連', skill.color, '18px', '0.1s');
                    bullet.style.zIndex = '120';
                    let bPos = { x: startX, y: startY };
                    const speed = 7; // 子彈飛行速度

                    const trackLogic = () => {
                        if (gameState !== 'BATTLE' || bossStats.hp <= 0 || !bullet.parentElement) {
                            bullet.remove();
                            return;
                        }

                        // 計算朝向魔王中心點的向量 (魔王是 2x2，所以中心加 1)
                        const targetX = (bossStats.pos.x + 1) * CELL_SIZE;
                        const targetY = (bossStats.pos.y + 1) * CELL_SIZE;
                        const dx = targetX - bPos.x;
                        const dy = targetY - bPos.y;
                        const dist = Math.sqrt(dx * dx + dy * dy);

                        if (dist < 25) { // 擊中判定距離
                            damageBoss(skill.damage);
                            bullet.style.transform += ' scale(2)';
                            bullet.style.opacity = '0';
                            setTimeout(() => bullet.remove(), 100);
                            return;
                        }

                        // 更新位置並持續追蹤
                        bPos.x += (dx / dist) * speed;
                        bPos.y += (dy / dist) * speed;
                        bullet.style.transform = `translate(${bPos.x - startX}px, ${bPos.y - startY}px) rotate(${Date.now() % 360}deg)`;
                        
                        requestAnimationFrame(trackLogic);
                    };
                    requestAnimationFrame(trackLogic);
                    // 超過 3 秒未命中則自動消失
                    setTimeout(() => { if(bullet.parentElement) bullet.remove(); }, 3000);
                }, i * 300); // 每隔 0.3 秒發射一顆
            }
        } else if (skill.name === '環') {
            // 確保旋轉動畫定義存在
            if (!document.getElementById('shield-style')) {
                const style = document.createElement('style');
                style.id = 'shield-style';
                style.innerHTML = `@keyframes shield-rotate { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }`;
                document.head.appendChild(style);
            }

            // 建立旋轉環繞容器
            const ringContainer = document.createElement('div');
            ringContainer.style.cssText = `
                position: absolute; top: 0; left: 0; width: 100%; height: 100%;
                pointer-events: none; z-index: 50; 
                animation: shield-rotate 3s linear infinite;
            `;
            
            const radius = 85; // 旋轉半徑比盾(45)大
            const chars = [];
            for (let i = 0; i < 6; i++) {
                const part = document.createElement('div');
                
                // 新增：內部容器用於字體自轉，外部容器用於公轉定位
                const inner = document.createElement('div');
                inner.textContent = '環';
                inner.style.animation = 'shield-rotate 1s linear infinite';
                inner.style.display = 'inline-block';
                part.appendChild(inner);

                const angle = (i * 60) * (Math.PI / 180);
                part.style.cssText = `
                    position: absolute; left: 50%; top: 50%;
                    transform: translate(-50%, -50%) translate(${Math.cos(angle) * radius}px, ${Math.sin(angle) * radius}px);
                    color: ${skill.color}; font-size: 20px; font-weight: bold; transition: all 0.5s cubic-bezier(0.4, 0, 0.2, 1);
                `;
                ringContainer.appendChild(part);
                chars.push({ el: part, angle: angle });
            }
            playerEntity.appendChild(ringContainer);

            // 持續傷害邏輯：每 0.8 秒判定一次距離
            const dmgInterval = setInterval(() => {
                if (gameState !== 'BATTLE' || bossStats.hp <= 0) return;
                const dx = (playerPos.x + 0.5) - (bossStats.pos.x + 1);
                const dy = (playerPos.y + 0.5) - (bossStats.pos.y + 1);
                const dist = Math.sqrt(dx*dx + dy*dy) * CELL_SIZE;
                if (dist < radius + 40) { // 判定半徑考慮到魔王體積
                    damageBoss(skill.damage);
                }
            }, 800);

            // 4 秒後結束並散開
            setTimeout(() => {
                clearInterval(dmgInterval);
                ringContainer.style.animationPlayState = 'paused';
                chars.forEach(c => {
                    // 向外散射效果
                    c.el.style.transform = `translate(-50%, -50%) translate(${Math.cos(c.angle) * radius * 3}px, ${Math.sin(c.angle) * radius * 3}px) scale(0.1)`;
                    c.el.style.opacity = '0';
                });
                setTimeout(() => ringContainer.remove(), 500);
            }, 4000);
        } else if (skill.name === '導') {
            const effect = createParticle(startX, startY, '導', skill.color, '32px', '0.5s');
            const tx = (bossStats.pos.x + 0.5) * CELL_SIZE;
            const ty = (bossStats.pos.y + 0.5) * CELL_SIZE;
            
            requestAnimationFrame(() => {
                effect.style.transform = `translate(${tx - startX}px, ${ty - startY}px) scale(1.5)`;
                effect.style.textShadow = `0 0 20px ${skill.color}`;
            });
            
            setTimeout(() => {
                effect.style.opacity = '0';
                setTimeout(() => effect.remove(), 500);
                checkHit(skill);
            }, 500);
        } else if (skill.name === '獄') {
            const effect = createParticle(startX, startY, '獄', skill.color, '32px', '0.4s');
            const range = skill.range || 6;
            const tx = bossStats.isMarked ? (bossStats.pos.x + 0.5) * CELL_SIZE : startX + lastDir.x * range * CELL_SIZE;
            const ty = bossStats.isMarked ? (bossStats.pos.y + 0.5) * CELL_SIZE : startY + lastDir.y * range * CELL_SIZE;
            
            requestAnimationFrame(() => {
                effect.style.transform = `translate(${tx - startX}px, ${ty - startY}px) scale(1.2)`;
            });
            setTimeout(() => {
                effect.remove();
                checkHit(skill);
            }, 400);
        } else if (skill.name === '劍') {
            const range = skill.range || 12;
            const targetX = bossStats.isMarked ? (bossStats.pos.x + 0.5) * CELL_SIZE : startX + lastDir.x * range * CELL_SIZE;
            const targetY = bossStats.isMarked ? (bossStats.pos.y + 0.5) * CELL_SIZE : startY + lastDir.y * range * CELL_SIZE;
            
            const sword = createParticle(startX, startY, '劍', skill.color, '35px', '0.2s');
            // 計算旋轉角度讓劍尖朝向目標
            const angle = Math.atan2(targetY - startY, targetX - startX) * 180 / Math.PI;
            sword.style.transform = `rotate(${angle + 45}deg)`; 
            
            requestAnimationFrame(() => {
                sword.style.transform = `translate(${targetX - startX}px, ${targetY - startY}px) rotate(${angle + 45}deg) scale(1.2)`;
            });
            setTimeout(() => {
                sword.style.opacity = '0';
                setTimeout(() => sword.remove(), 200);
                checkHit(skill);
            }, 200);
        } else if (skill.name === '陣') {
            // 1. 定位：捕捉發動瞬間玩家的腳下位置
            const hitX = playerPos.x;
            const hitY = playerPos.y;

            // 2. 預警特效：在腳下產生一個虛幻的預警法陣字樣
            const warning = createParticle(hitX * CELL_SIZE, hitY * CELL_SIZE, '陣', skill.color, '40px', '2s');
            warning.style.opacity = '0.4';
            warning.style.filter = 'blur(3px)';
            warning.style.transform = 'scale(0.5)';
            requestAnimationFrame(() => {
                warning.style.transform = 'scale(1.2) rotate(180deg)';
            });

            // 3. 2秒後在原本定位的位置發動陣法
            setTimeout(() => {
                if (gameState !== 'BATTLE') {
                    warning.remove();
                    return;
                }
                warning.remove();

            // 建立法陣頂點 (五角星形狀)
            const formationParts = [];
            const radius = 2.5; // 法陣半徑
            const vertices = [];

            // 計算五個頂點座標
            for (let i = 0; i < 5; i++) {
                const angle = (i * 72 - 90) * Math.PI / 180;
                vertices.push({
                    x: hitX + Math.cos(angle) * radius,
                    y: hitY + Math.sin(angle) * radius
                });
            }

            // 放置「陣」字頂點
            vertices.forEach(v => {
                const p = createParticle(v.x * CELL_SIZE, v.y * CELL_SIZE, '陣', skill.color, '20px', '5s');
                p.style.zIndex = '60';
                p.style.textShadow = `0 0 10px ${skill.color}`;
                formationParts.push(p);
            });

            // 繪製五芒星連接線 (連接順序：0 -> 2 -> 4 -> 1 -> 3 -> 0)
            const starOrder = [0, 2, 4, 1, 3, 0];
            for (let i = 0; i < starOrder.length - 1; i++) {
                const start = vertices[starOrder[i]];
                const end = vertices[starOrder[i+1]];
                
                const x1 = start.x * CELL_SIZE + 12; // 加上偏移量讓線條從文字中心出發
                const y1 = start.y * CELL_SIZE + 12;
                const x2 = end.x * CELL_SIZE + 12;
                const y2 = end.y * CELL_SIZE + 12;
                
                const length = Math.sqrt(Math.pow(x2 - x1, 2) + Math.pow(y2 - y1, 2));
                const angle = Math.atan2(y2 - y1, x2 - x1) * 180 / Math.PI;
                
                const line = document.createElement('div');
                line.style.cssText = `
                    position: absolute; left: ${x1}px; top: ${y1}px;
                    width: ${length}px; height: 2px; background: ${skill.color};
                    transform-origin: 0 50%; transform: rotate(${angle}deg);
                    z-index: 55; box-shadow: 0 0 8px ${skill.color};
                    opacity: 0.6; pointer-events: none; transition: opacity 0.5s;
                `;
                mapWrapper.appendChild(line);
                formationParts.push(line);
            }

            // 持續雷擊邏輯
            let ticks = 0;
            const timer = setInterval(() => {
                if (gameState !== 'BATTLE' || bossStats.hp <= 0) {
                    clearInterval(timer);
                    formationParts.forEach(p => p.remove());
                    return;
                }

                const bx = bossStats.pos.x;
                const by = bossStats.pos.y;
                // 判定 BOSS (2x2) 是否在 5x5 法陣範圍內
                const inZone = (bx >= hitX - 3 && bx <= hitX + 2 && by >= hitY - 3 && by <= hitY + 2);

                if (inZone) {
                    damageBoss(skill.damage);
                    // 產生雷擊粒子
                    const bolt = createParticle((bx + Math.random()) * CELL_SIZE, (by + Math.random()) * CELL_SIZE, '雷', '#f1c40f', '35px', '0.1s');
                    setTimeout(() => bolt.remove(), 150);
                }

                if (++ticks >= 10) { // 持續 5 秒 (0.5秒一跳)
                    clearInterval(timer);

                    // 爆裂最後一擊邏輯
                    const bx = bossStats.pos.x;
                    const by = bossStats.pos.y;
                    const inZone = (bx >= hitX - 3 && bx <= hitX + 2 && by >= hitY - 3 && by <= hitY + 2);
                    if (inZone && bossStats.hp > 0) {
                        damageBoss(skill.damage * 4); // 造成額外 4 倍傷害作為結尾
                        const burst = createParticle(hitX * CELL_SIZE, hitY * CELL_SIZE, '破', skill.color, '80px', '0.6s');
                        burst.style.zIndex = '150';
                        requestAnimationFrame(() => {
                            burst.style.transform = 'scale(2.5)';
                            burst.style.opacity = '0';
                        });
                        setTimeout(() => burst.remove(), 600);
                    }

                    formationParts.forEach(p => {
                        p.style.opacity = '0';
                        setTimeout(() => p.remove(), 500);
                    });
                }
            }, 500);
            }, 2000);
        } else if (skill.name === '溯') {
            // 核心邏輯：重置除了自己以外的所有技能 CD
            playerStats.lastUsed = playerStats.lastUsed.map((time, i) => {
                return equippedSkills[i] === '溯' ? time : 0;
            });

            // 視覺特效：青色時間波紋
            const ripple = createParticle(startX, startY, '溯', skill.color, '40px', '0.8s');
            ripple.style.borderRadius = '50%';
            ripple.style.background = `radial-gradient(circle, ${skill.color}44, transparent)`;
            requestAnimationFrame(() => {
                ripple.style.transform = 'scale(6)';
                ripple.style.opacity = '0';
            });
            setTimeout(() => ripple.remove(), 800);
        } else if (skill.name === '祭') {
            // 核心邏輯：獻祭 30% 最大生命值
            const cost = playerStats.maxHp * 0.3;
            playerStats.hp = Math.max(1, playerStats.hp - cost); // 至少保留 1 點血
            
            // 更新血條 UI
            if (playerHealthUI) {
                const percent = (playerStats.hp / playerStats.maxHp) * 100;
                playerHealthUI.style.width = `${percent}%`;
            }
            showDamageNumber(playerPos.x, playerPos.y, '祭', skill.color);

            // 進入 15 秒傷害翻倍狀態
            playerStats.isSacrificing = true;

            // 視覺特效：暗紅色血氣場
            const burst = createParticle(startX, startY, '祭', skill.color, '60px', '0.8s');
            requestAnimationFrame(() => {
                burst.style.transform = 'scale(4)';
                burst.style.opacity = '0';
            });
            setTimeout(() => burst.remove(), 800);

            playerEntity.style.transition = 'filter 0.3s, opacity 0.3s'; // 僅針對濾鏡與透明度平滑，不影響移動
            playerEntity.style.filter = 'drop-shadow(0 0 20px #8e2113) contrast(1.5)';

            // 每隔一秒產生血氣粒子，隨玩家移動跟隨
            const auraTimer = setInterval(() => {
                if (!playerStats.isSacrificing || gameState !== 'BATTLE') {
                    clearInterval(auraTimer);
                    return;
                }
                // 這裡動態獲取當前玩家位置
                const p = createParticle(playerPos.x * CELL_SIZE + 5, playerPos.y * CELL_SIZE + 5, '血', '#ff4d4d', '16px', '1.5s');
                p.style.zIndex = '95'; 
                requestAnimationFrame(() => {
                    // 粒子隨機向上飄散並縮小消失
                    p.style.transform = `translate(${(Math.random() - 0.5) * 60}px, -80px) scale(2)`;
                    p.style.opacity = '0';
                });
                setTimeout(() => p.remove(), 1500);
            }, 800); // 頻率稍微調快一點（0.8秒一發）讓視覺更密集

            setTimeout(() => {
                playerStats.isSacrificing = false;
                playerEntity.style.filter = 'none';
            }, 15000);
        } else {
            const effect = createParticle(startX, startY, skill.name, skill.color);
            const range = skill.range || 5;
            requestAnimationFrame(() => {
                effect.style.transform = `translate(${lastDir.x * range * CELL_SIZE}px, ${lastDir.y * range * CELL_SIZE}px)`;
                effect.style.opacity = '0';
            });
            setTimeout(() => effect.remove(), 500);
            checkHit(skill);
        }
    }

    function updateActiveSkillSlots() {
        // 1. 檢查是否五個言靈皆已裝備
        const isFull = equippedSkills.every(s => s !== null);
        
        // 2. 注入門的金光閃爍動畫樣式 (若尚未存在)
        if (!document.getElementById('door-glow-style')) {
            const style = document.createElement('style');
            style.id = 'door-glow-style';
            style.innerHTML = `
                @keyframes door-glow {
                    0% { color: #2c3e50; text-shadow: none; transform: scale(1); }
                    50% { color: #d4af37; text-shadow: 0 0 15px #f1c40f, 0 0 30px #d4af37; transform: scale(1.3); }
                    100% { color: #2c3e50; text-shadow: none; transform: scale(1); }
                }
            `;
            document.head.appendChild(style);
        }

        // 3. 根據裝備狀態切換「門」的特效
        const doors = document.querySelectorAll('.door');
        doors.forEach(door => {
            if (isFull && gameState === 'PREP') {
                door.style.animation = 'door-glow 2s ease-in-out infinite';
                door.style.transition = 'all 0.5s';
            } else {
                door.style.animation = 'none';
                door.style.color = '#2c3e50';
                door.style.transform = 'scale(1)';
                door.style.textShadow = 'none';
            }
        });

        const CHINESE_NUMS = ['壹', '貳', '參', '肆', '伍'];

        // 4. 同步更新言靈冊的狀態（哪些已裝備）
        renderSkillLibrary(false); // 僅同步狀態，不重跑標題動畫

        skillSlots.forEach((slot, index) => {
            const skillId = equippedSkills[index];

            // 建立或更新按鍵提示 (壹-伍)
            let hintSpan = slot.querySelector('.slot-hint');
            if (!hintSpan) {
                hintSpan = document.createElement('span');
                hintSpan.classList.add('slot-hint');
                hintSpan.style.cssText = `
                    position: absolute; top: 2px; left: 4px; 
                    font-size: 12px; font-family: serif; 
                    color: #5d4037; opacity: 0.8; z-index: 3;
                    font-weight: bold;
                `;
                slot.appendChild(hintSpan);
            }
            hintSpan.textContent = CHINESE_NUMS[index];

            let textSpan = slot.querySelector('.slot-text');
            if (!textSpan) {
                textSpan = document.createElement('span');
                textSpan.classList.add('slot-text');
                textSpan.style.cssText = 'position: relative; z-index: 2;';
                slot.appendChild(textSpan);
            }
            
            let cdOverlay = slot.querySelector('.cd-overlay');
            if (!cdOverlay) {
                cdOverlay = document.createElement('div');
                cdOverlay.classList.add('cd-overlay');
                cdOverlay.style.cssText = `
                    position: absolute; bottom: 0; left: 0; width: 100%; height: 0%;
                    background: rgba(0, 0, 0, 0.8); pointer-events: none; z-index: 1;
                `;
                slot.style.position = 'relative';
                slot.style.overflow = 'hidden';
                slot.appendChild(cdOverlay);
            }

            textSpan.textContent = skillId ? skillId : '';

            if (skillId) {
                slot.classList.add('filled');
                slot.style.color = SKILL_DATA[skillId].color;
            } else {
                slot.classList.remove('filled');
                slot.style.color = '';
                cdOverlay.style.height = '0%';
            }
        });
    }

    // 動態更新冷卻視覺效果
    function updateCooldownDisplay() {
        const now = Date.now();
        skillSlots.forEach((slot, index) => {
            const skillId = equippedSkills[index];
            if (!skillId) return;

            const skill = SKILL_DATA[skillId];
            const elapsed = now - playerStats.lastUsed[index];
            const remaining = Math.max(0, skill.cooldown - elapsed);
            const percent = (remaining / skill.cooldown) * 100;

            const cdOverlay = slot.querySelector('.cd-overlay');
            if (cdOverlay) {
                // percent 隨剩餘時間從 100 變到 0，頂部邊緣會向下移動（下降效果）
                cdOverlay.style.height = percent > 0 ? `${percent}%` : '0%';
                // 冷卻完成後隱藏，避免微小邊界問題
                cdOverlay.style.display = percent > 0 ? 'block' : 'none';
                // 當冷卻中時，文字稍微變暗
                slot.style.opacity = remaining > 0 ? '0.7' : '1';
            }
        });
        requestAnimationFrame(updateCooldownDisplay);
    }

    skillLibrary.addEventListener('click', (e) => {
        if (!e.target.classList.contains('skill-item')) return;
        
        const skillId = e.target.dataset.skill;
        const firstEmptyIndex = equippedSkills.findIndex(slot => slot === null);
        
        if (firstEmptyIndex !== -1 && !equippedSkills.includes(skillId)) {
            equippedSkills[firstEmptyIndex] = skillId;
            updateActiveSkillSlots();
        }
    });

    document.getElementById('skill-slots').addEventListener('click', (e) => {
        const skillSlot = e.target.closest('.active-skill-slot');
        if (!skillSlot) return;

        const slotIndex = parseInt(skillSlot.dataset.slot) - 1;

        // 只有在開啟裝備介面（選字時）才可以透過點擊快捷列來更換或卸下字
        if (!isModalOpen) return;

        equippedSkills[slotIndex] = null;
        updateActiveSkillSlots();
    });

    // 監聽關閉按鈕點擊，允許使用滑鼠關閉介面
    closeModalBtn.addEventListener('click', () => {
        if (isModalOpen) toggleModal();
    });

    // 初始化文字庫 (把 SKILL_DATA 的字加入到裝備介面)
    function renderSkillLibrary(forceTitleRefresh = false) {
        if (!skillLibrary) return;

        // 1. 處理標題：確保不會誤刪文字庫容器
        let modalTitle = equipmentModal.querySelector('.ancient-title');
        if (!modalTitle) {
            modalTitle = document.createElement('h2');
            modalTitle.classList.add('ancient-title');
            equipmentModal.prepend(modalTitle);
        }

        // 1.5 注入捲軸拉開動畫 (若尚未存在)
        if (!document.getElementById('scroll-open-style')) {
            const style = document.createElement('style');
            style.id = 'scroll-open-style';
            style.innerHTML = `
                @keyframes scroll-pull-left {
                    0% { transform: translateX(40px); opacity: 0; }
                    100% { transform: translateX(0); opacity: 1; }
                }
                @keyframes scroll-pull-right {
                    0% { transform: translateX(-40px); opacity: 0; }
                    100% { transform: translateX(0); opacity: 1; }
                }
                @keyframes scroll-body-expand {
                    0% { transform: scaleX(0); opacity: 0; }
                    100% { transform: scaleX(1); opacity: 1; }
                }
            `;
            document.head.appendChild(style);
        }

        // 僅在強制刷新或標題內容為空時才重構標題動畫
        if (forceTitleRefresh || modalTitle.innerHTML === '') {
            modalTitle.innerHTML = '';
            modalTitle.style.cssText = `
                font-family: "Noto Serif TC", "Songti TC", serif;
                color: #3d2b1f; font-size: 36px;
                margin-top: 10px;
                margin-bottom: 25px; font-weight: 900;
                text-shadow: 1px 1px 0px #ffffff, 2px 2px 5px rgba(0,0,0,0.2);
                display: flex; align-items: center; justify-content: center;
            `;

            // 建立捲軸軸心裝飾的函式
            const createScrollHandle = () => {
                const handle = document.createElement('div');
                handle.style.cssText = `
                    width: 10px; height: 42px;
                    background: linear-gradient(to bottom, #2f3542, #5d4037, #2f3542);
                    border-radius: 3px;
                    box-shadow: 1px 1px 3px rgba(0,0,0,0.4);
                    position: relative;
                `;
                const capStyle = 'content: ""; position: absolute; width: 14px; height: 4px; background: #3d2b1f; left: -2px; border-radius: 2px;';
                const topCap = document.createElement('div'); topCap.style.cssText = capStyle + 'top: -2px;';
                const bottomCap = document.createElement('div'); bottomCap.style.cssText = capStyle + 'bottom: -2px;';
                handle.appendChild(topCap);
                handle.appendChild(bottomCap);
                return handle;
            };

            const leftHandle = createScrollHandle();
            leftHandle.style.animation = 'scroll-pull-left 0.8s cubic-bezier(0.2, 0.8, 0.2, 1) forwards';
            modalTitle.appendChild(leftHandle);

            const titleText = document.createElement('span');
            titleText.textContent = '言靈冊';
            titleText.style.cssText = `
                letter-spacing: 16px;
                text-indent: 16px;
                margin: 0 -5px;
                background: linear-gradient(to bottom, #e8d5b5, #fdfaf2 15%, #fdfaf2 85%, #e8d5b5);
                padding: 5px 30px;
                border-top: 2px solid #5d4037;
                border-bottom: 2px solid #5d4037;
                box-shadow: 0 4px 10px rgba(0,0,0,0.1);
                transform-origin: center;
                animation: scroll-body-expand 0.8s cubic-bezier(0.2, 0.8, 0.2, 1) forwards;
                z-index: -1;
            `;
            modalTitle.appendChild(titleText);

            const rightHandle = createScrollHandle();
            rightHandle.style.animation = 'scroll-pull-right 0.8s cubic-bezier(0.2, 0.8, 0.2, 1) forwards';
            modalTitle.appendChild(rightHandle);
        }

        // 2. 重置文字庫容器樣式
        skillLibrary.innerHTML = '';
        skillLibrary.style.display = 'grid';
        skillLibrary.style.gridTemplateColumns = 'repeat(5, 60px)';
        skillLibrary.style.gap = '10px';
        skillLibrary.style.justifyItems = 'center';
        skillLibrary.style.justifyContent = 'center';
        
        // 建立敘述顯示區域
        const descBox = document.createElement('div');
        descBox.id = 'skill-desc-display';
        descBox.style.cssText = `
            grid-column: span 5;
            width: 100%;
            margin-top: 20px;
            padding: 15px;
            border-top: 1px dashed #5d4037;
            font-family: "Noto Serif TC", "Songti TC", serif;
            color: #5d4037;
            height: 100px; /* 使用固定高度防止內容變化時導致佈局跳動 */
            text-align: center;
            font-size: 18px;
            line-height: 1.6;
            box-sizing: border-box;
            display: flex; flex-direction: column; justify-content: center;
        `;
        descBox.textContent = '點選或輕觸言靈以觀其奧義';

        Object.keys(SKILL_DATA).forEach(key => {
            const skillItem = document.createElement('div');
            const isEquipped = equippedSkills.includes(key);
            
            skillItem.classList.add('skill-item');
            skillItem.dataset.skill = key;
            skillItem.textContent = key;
            
            // 強化印章風格樣式
            skillItem.style.cssText = `
                width: 50px;
                height: 50px;
                font-size: 28px;
                display: flex;
                justify-content: center;
                align-items: center;
                cursor: ${isEquipped ? 'default' : 'pointer'};
                font-family: "Noto Serif TC", "Songti TC", serif;
                color: ${SKILL_DATA[key].color};
                border: 2px solid ${SKILL_DATA[key].color}44;
                background: ${isEquipped ? '#f0f0f0' : 'rgba(93, 64, 55, 0.05)'};
                opacity: ${isEquipped ? '0.3' : '1'};
                transition: all 0.2s ease;
                border-radius: 4px;
                box-shadow: ${isEquipped ? 'none' : '2px 2px 5px rgba(0,0,0,0.1)'};
                user-select: none;
            `;
            
            // 增加滑鼠懸停事件
            skillItem.addEventListener('mouseenter', () => {
                const data = SKILL_DATA[key];
                
                // 根據技能名稱或屬性判斷特殊效果 (異能)
                let effect = '無';
                const effectMap = {
                    '冰': '凍結 (限制行動 2秒)',
                    '縛': '定身 (強制定在原地 2秒)',
                    '咒': '詛咒 (降低移速與攻頻 5秒)',
                    '炎': '灼燒 (產生 3x3 持續火場 3秒)',
                    '盾': '護盾 (抵擋傷害並發光 3秒)',
                    '影': '隱身 (完全無敵且半透明 3秒)',
                    '閃': '瞬步 (穿透障礙並留下殘影)',
                    '吸': `吞噬 (命中後吸取 ${data.heal} 點生命)`,
                    '治': '回春 (施法瞬間恢復生命)',
                    '震': '地震 (周圍 3x3 範圍傷害並抖動螢幕)',
                    '波': '擊退 (發射三連波並震退敵人)',
                    '引': '牽引 (將敵人拉向自身)',
                    '連': '連發 (連續發射三枚追蹤彈)',
                    '環': '法環 (環繞周身傷害並最終散開)',
                    '溯': '回溯 (瞬間重置其他所有技能冷卻)',
                    '祭': '血祭 (獻祭30%生命，15秒內攻擊傷害翻倍)'
                };
                effect = effectMap[data.name] || (data.heal ? `吸取 (${data.heal} HP)` : '純粹威能');
                
                if (!isEquipped) {
                    skillItem.style.transform = 'scale(1.1) translateY(-2px)';
                    skillItem.style.boxShadow = `0 5px 15px ${data.color}33`;
                    skillItem.style.borderColor = data.color;
                }

                descBox.innerHTML = `
                    <div style="font-size: 20px; margin-bottom: 5px; color: ${data.color};"><strong>【${data.name}】</strong> — ${data.description}</div>
                    <div style="font-size: 14px; opacity: 0.9; letter-spacing: 1px; color: #5d4037;">
                        威能 <span style="color:#8e2113">${data.damage || 0}</span> | 
                        息時 <span style="color:#2f3542">${data.cooldown/1000}s</span> | 
                        異能 <span style="color:#264653">${effect}</span>
                    </div>
                    ${isEquipped ? '<div style="font-size:12px; color:#aaa; margin-top:5px;">( 已入冊 )</div>' : ''}
                `;
            });

            skillItem.addEventListener('mouseleave', () => {
                if (!isEquipped) {
                    skillItem.style.transform = 'none';
                    skillItem.style.boxShadow = '2px 2px 5px rgba(0,0,0,0.1)';
                    skillItem.style.borderColor = `${SKILL_DATA[key].color}44`;
                }
                descBox.textContent = '點選或輕觸言靈以觀其奧義';
            });

            skillLibrary.appendChild(skillItem);
        });

        skillLibrary.appendChild(descBox);
    }

    // 祭壇粒子特效：產生墨煙與光點
    function startAltarEffect() {
        // 確保父容器有定位基準
        mapWrapper.style.position = 'relative';
        setInterval(() => {
            // 只有在整備階段且祭壇存在時才產生粒子
            if (gameState !== 'PREP') return;

            const isInk = Math.random() > 0.3; // 70% 機率產生墨煙，30% 產生金光
            const p = document.createElement('div');
            
            // 隨機初始位置 (在祭壇格子 30x30 範圍內)
            const startX = armoryPos.x * CELL_SIZE + Math.random() * CELL_SIZE;
            const startY = armoryPos.y * CELL_SIZE + Math.random() * CELL_SIZE;
            
            p.style.cssText = `
                position: absolute;
                left: 0; top: 0;
                width: ${isInk ? '16px' : '8px'}px;
                height: ${isInk ? '16px' : '8px'}px;
                background: ${isInk ? '#2f3542' : '#d4af37'};
                border-radius: 50%;
                filter: blur(${isInk ? '3px' : '0px'});
                pointer-events: none;
                z-index: 200;
                opacity: 0.8;
                transform: translate(${startX}px, ${startY}px);
                transition: transform ${2 + Math.random() * 2}s ease-out, opacity 2s ease-out;
            `;
            mapWrapper.appendChild(p);

            // 動畫效果：緩緩上升並隨機左右飄移，最後消失
            setTimeout(() => {
                const drift = (Math.random() - 0.5) * 50;
                p.style.transform = `translate(${startX + drift}px, ${startY - 100}px) scale(${isInk ? 1.5 : 0.1})`;
                p.style.opacity = '0';
            }, 100);

            // 清除 DOM
            setTimeout(() => p.remove(), 4000);
        }, 150); // 稍微加快產生速度，讓效果更明顯
    }

    // 初始化
    renderMap();
    renderSkillLibrary();
    updateActiveSkillSlots();
    updateCooldownDisplay(); // 啟動冷卻監控循環
    startAltarEffect(); // 啟動祭壇環境特效
    createPlayerUI();   // 建立玩家血條
});