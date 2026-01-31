// 排行版管理脚本
class LeaderboardManager {
    constructor() {
        this.init();
    }

    init() {
        this.loadAndDisplayLeaderboards();
        this.setupEventListeners();
    }

    setupEventListeners() {
        document.getElementById('clearLeaderboard')?.addEventListener('click', () => {
            if (confirm('确认清除所有排行版数据? 此操作无法撤销！')) {
                this.clearAllLeaderboards();
            }
        });

        document.getElementById('downloadLeaderboard')?.addEventListener('click', () => {
            this.downloadLeaderboards();
        });
    }

    loadAndDisplayLeaderboards() {
        const difficulties = ['easy', 'medium', 'hard', 'expert'];
        difficulties.forEach(difficulty => {
            this.displayLeaderboard(difficulty);
        });
    }

    displayLeaderboard(difficulty) {
        const key = `leaderboard_${difficulty}`;
        const scores = JSON.parse(localStorage.getItem(key) || '[]');
        const tableId = `leaderboard-${difficulty}`;
        const tbody = document.querySelector(`#${tableId} tbody`);
        
        tbody.innerHTML = '';

        if (scores.length === 0) {
            const tr = document.createElement('tr');
            tr.className = 'empty-row';
            tr.innerHTML = '<td colspan="4" style="color: #999; padding: 20px;">暂无记录</td>';
            tbody.appendChild(tr);
            return;
        }

        scores.forEach((item, index) => {
            const tr = document.createElement('tr');
            
            // 设置排名样式
            let rankClass = '';
            if (index === 0) rankClass = 'rank-1';
            else if (index === 1) rankClass = 'rank-2';
            else if (index === 2) rankClass = 'rank-3';
            
            tr.className = rankClass;
            
            const medal = index === 0 ? '🥇' : index === 1 ? '🥈' : index === 2 ? '🥉' : '';
            
            tr.innerHTML = `
                <td>${medal ? medal : index + 1}</td>
                <td>${item.score}</td>
                <td>${item.level}</td>
                <td>${item.date}</td>
            `;
            tbody.appendChild(tr);
        });
    }

    clearAllLeaderboards() {
        const difficulties = ['easy', 'medium', 'hard', 'expert'];
        difficulties.forEach(difficulty => {
            localStorage.removeItem(`leaderboard_${difficulty}`);
        });
        this.loadAndDisplayLeaderboards();
        alert('所有排行版数据已清除');
    }

    downloadLeaderboards() {
        const difficulties = ['easy', 'medium', 'hard', 'expert'];
        const difficultyNames = {
            easy: '简单',
            medium: '中等',
            hard: '困难',
            expert: '专家'
        };

        let csvContent = '难度,排名,积分,等级,日期\n';

        difficulties.forEach(difficulty => {
            const key = `leaderboard_${difficulty}`;
            const scores = JSON.parse(localStorage.getItem(key) || '[]');
            
            scores.forEach((item, index) => {
                csvContent += `${difficultyNames[difficulty]},${index + 1},${item.score},${item.level},"${item.date}"\n`;
            });
        });

        // 创建Blob和下载链接
        const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement('a');
        const url = URL.createObjectURL(blob);
        
        link.setAttribute('href', url);
        link.setAttribute('download', `俄罗斯方块排行版_${new Date().toISOString().split('T')[0]}.csv`);
        link.style.visibility = 'hidden';
        
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        
        alert('排行版数据已下载');
    }
}

// 初始化
document.addEventListener('DOMContentLoaded', () => {
    new LeaderboardManager();
});
