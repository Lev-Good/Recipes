import React, { useState, useEffect, useRef } from 'react';
import recipesData from './data/recipes.json';
import otherRecipesData from './data/other_recipes.json';

// Category mapping for the 41 approved recipes
const categoryMap = {
  "וופל בלגי – רבקי": "ארוחות קלות ומאפים",
  "וופל בלגי – לקס": "ארוחות קלות ומאפים",
  "שניצל": "מנות עיקריות",
  "משקה חלב מוקצף": "משקאות",
  "קורנפלקס": "ארוחות קלות ומאפים",
  "עוגיות שוקו צ'יפס": "מתוקים ואפייה",
  "מקלות שומשום": "ארוחות קלות ומאפים",
  "רוטב פיצה": "סלטים ומטבלים",
  "אייס קפה": "משקאות",
  "סופלה": "מתוקים ואפייה",
  "פיתות": "ארוחות קלות ומאפים",
  "לחמניות שירימירי": "ארוחות קלות ומאפים",
  "אלפחורס": "מתוקים ואפייה",
  "מטבל חסה": "סלטים ומטבלים",
  "עוגת פרורים נחמה רותי": "מתוקים ואפייה",
  "בלינצ'ס": "ארוחות קלות ומאפים",
  "לחמניות שום של עליזה": "ארוחות קלות ומאפים",
  "בראוניס": "מתוקים ואפייה",
  "משולשי עוגיות": "מתוקים ואפייה",
  "סופגניות חלביות": "ארוחות קלות ומאפים",
  "פשטידת פטריות רוטשילד": "פשטידות וירקות",
  "פשטידת בצל בתיה": "פשטידות וירקות",
  "עוגת שוקולד [לא נוסה עדיין!]": "מתוקים ואפייה",
  "עוגת קפה פרורים [רבקי ברגמן לא נוסה עדיין]": "מתוקים ואפייה",
  "עוגיות רעידת אדמה פשוטות": "מתוקים ואפייה",
  "עוגיות רעידת אדמה מושקעות": "מתוקים ואפייה",
  "עוגיות דבש": "מתוקים ואפייה",
  "דובשניות": "מתוקים ואפייה",
  "גמבות": "ארוחות קלות ומאפים",
  "עוגת שמרים": "ארוחות קלות ומאפים",
  "חזה עוף נחמי": "מנות עיקריות",
  "פסטה מתובלת נחמי": "מנות עיקריות",
  "אורז בתנור נחמי": "מנות עיקריות",
  "גבינת ירקות קשה – לא נוסה עדיין": "פשטידות וירקות",
  "עוגת קפה": "מתוקים ואפייה",
  "עוגת שוקולד פירורים בלי ש. מריר": "מתוקים ואפייה",
  "קואקר": "מתוקים ואפייה",
  "מטבל חסה [לא מוכר]": "סלטים ומטבלים",
  "טורט קפה": "מתוקים ואפייה",
  "חזה עם גמבה - דונט": "מנות עיקריות",
  "כדורים - ברן": "מתוקים ואפייה"
};

// Quantity Scaler Helper
function scaleIngredientText(text, scale) {
  if (scale === 1) return text;
  
  // Regex to extract leading quantity and the rest of the text
  // Supports decimals (1.5), fractions (3\4, 1/2), integers, +/- prefixes
  const regex = /^([+-]?\d+(?:[\./\\]\d+)?)\s*(.*)$/;
  const match = text.trim().match(regex);
  if (!match) return text;
  
  const qtyStr = match[1];
  const rest = match[2];
  
  const normalizedQty = qtyStr.replace('\\', '/');
  let value = 0;
  
  if (normalizedQty.includes('/')) {
    const parts = normalizedQty.split('/');
    if (parts.length === 2) {
      // Swapped fraction due to RTL rendering in Word (e.g. 4\3 means 3/4)
      if (qtyStr.includes('\\')) {
        value = parseFloat(parts[1]) / parseFloat(parts[0]);
      } else {
        value = parseFloat(parts[0]) / parseFloat(parts[1]);
      }
    }
  } else {
    value = parseFloat(normalizedQty);
  }
  
  if (isNaN(value) || value <= 0) return text;
  
  const scaledValue = value * scale;
  let formattedVal;
  
  if (scaledValue % 1 === 0) {
    formattedVal = scaledValue.toString();
  } else {
    formattedVal = scaledValue.toFixed(2).replace(/\.?0+$/, '');
  }
  
  return `${formattedVal} ${rest}`;
}

export default function App() {
  const [currentTab, setCurrentTab] = useState('home');
  const [theme, setTheme] = useState('light');
  const [selectedRecipe, setSelectedRecipe] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('הכל');
  const [checkedIngredients, setCheckedIngredients] = useState(new Set());
  const [quantityScale, setQuantityScale] = useState(1);
  const [featuredRecipe, setFeaturedRecipe] = useState(null);
  
  // Other recipes explorer states
  const [selectedFolder, setSelectedFolder] = useState('כללי');
  const [selectedOtherFile, setSelectedOtherFile] = useState(null);
  
  // Meal Planner states
  const [plannerSelectedCategories, setPlannerSelectedCategories] = useState({
    "מנות עיקריות": true,
    "ארוחות קלות ומאפים": true,
    "מתוקים ואפייה": true,
    "סלטים ומטבלים": false,
    "פשטידות וירקות": false,
    "משקאות": false
  });
  const [generatedMenu, setGeneratedMenu] = useState(null);

  // Cooking Timer states
  const [timerTime, setTimerTime] = useState(0);
  const [timerRunning, setTimerRunning] = useState(false);
  const [timerMin, setTimerMin] = useState(0);
  const [timerSec, setTimerSec] = useState(0);
  const timerInterval = useRef(null);

  // Set random featured recipe on mount
  useEffect(() => {
    if (recipesData && recipesData.length > 0) {
      // Pick a high-quality approved recipe
      const approved = recipesData.filter(r => !r.not_tested);
      const randomRecipe = approved[Math.floor(Math.random() * approved.length)];
      setFeaturedRecipe(randomRecipe);
    }
  }, []);

  // Theme Syncing
  const toggleTheme = () => {
    const nextTheme = theme === 'light' ? 'dark' : 'light';
    setTheme(nextTheme);
    if (nextTheme === 'dark') {
      document.body.classList.add('dark-mode');
    } else {
      document.body.classList.remove('dark-mode');
    }
  };

  // Cooking Timer logic
  useEffect(() => {
    if (timerRunning) {
      timerInterval.current = setInterval(() => {
        setTimerTime(prev => {
          if (prev <= 1) {
            setTimerRunning(false);
            clearInterval(timerInterval.current);
            playTimerAlert();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    } else {
      clearInterval(timerInterval.current);
    }
    return () => clearInterval(timerInterval.current);
  }, [timerRunning]);

  const handleStartTimer = () => {
    const totalSeconds = (parseInt(timerMin) || 0) * 60 + (parseInt(timerSec) || 0);
    if (totalSeconds > 0) {
      setTimerTime(totalSeconds);
      setTimerRunning(true);
    }
  };

  const handlePauseTimer = () => {
    setTimerRunning(prev => !prev);
  };

  const handleResetTimer = () => {
    setTimerRunning(false);
    setTimerTime(0);
    setTimerMin(0);
    setTimerSec(0);
  };

  const playTimerAlert = () => {
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      
      // Play a sequence of 3 gentle culinary beeps
      const playBeep = (time, freq) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, time);
        gain.gain.setValueAtTime(0, time);
        gain.gain.linearRampToValueAtTime(0.4, time + 0.05);
        gain.gain.exponentialRampToValueAtTime(0.001, time + 0.5);
        osc.start(time);
        osc.stop(time + 0.5);
      };
      
      const now = ctx.currentTime;
      playBeep(now, 880);       // A5
      playBeep(now + 0.25, 987.77); // B5
      playBeep(now + 0.5, 1046.50); // C6
    } catch (e) {
      console.log("Audio not supported or blocked: ", e);
    }
  };

  const formatTime = (secs) => {
    const m = Math.floor(secs / 60).toString().padStart(2, '0');
    const s = (secs % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  };

  // Toggle checked ingredient
  const handleToggleIngredient = (idx, text) => {
    const key = `${selectedRecipe.id}-${idx}-${text}`;
    const next = new Set(checkedIngredients);
    if (next.has(key)) {
      next.delete(key);
    } else {
      next.add(key);
    }
    setCheckedIngredients(next);
  };

  // Meal Planner Logic
  const handlePlannerCheckboxToggle = (cat) => {
    setPlannerSelectedCategories(prev => ({
      ...prev,
      [cat]: !prev[cat]
    }));
  };

  const handleGenerateMealPlan = () => {
    const selectedCats = Object.keys(plannerSelectedCategories).filter(k => plannerSelectedCategories[k]);
    if (selectedCats.length === 0) {
      alert("אנא בחר קטגוריה אחת לפחות!");
      return;
    }

    const plan = [];
    selectedCats.forEach(cat => {
      // Filter recipes in this category
      const matched = recipesData.filter(r => {
        const recipeCat = categoryMap[r.raw_title] || "כללי";
        return recipeCat === cat && !r.not_tested; // Only suggest approved recipes!
      });
      if (matched.length > 0) {
        const chosen = matched[Math.floor(Math.random() * matched.length)];
        plan.push({
          category: cat,
          recipe: chosen
        });
      }
    });

    setGeneratedMenu(plan);
  };

  // Filters for Tried Recipes list
  const filteredRecipes = recipesData.filter(r => {
    const recipeCat = categoryMap[r.raw_title] || "כללי";
    const matchesCategory = categoryFilter === 'הכל' || recipeCat === categoryFilter;
    
    const matchesSearch = searchQuery === '' || 
      r.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      r.ingredients.some(ing => ing.text.toLowerCase().includes(searchQuery.toLowerCase()));

    return matchesCategory && matchesSearch;
  });

  // Folder and file count calculations for other recipes
  const folderCounts = {};
  otherRecipesData.forEach(folder => {
    folderCounts[folder.category] = folder.recipes.length;
  });

  const activeFolderData = otherRecipesData.find(f => f.category === selectedFolder) || { recipes: [] };

  return (
    <div className="app-container">
      {/* Sidebar / Navigation */}
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon">🍳</div>
          <div className="brand-text">
            <h1>המתכונים שלנו</h1>
            <p>הספר האינטראקטיבי והמשפחתי</p>
          </div>
        </div>

        <nav className="nav-links">
          <li className="nav-item">
            <button 
              className={`nav-button ${currentTab === 'home' && !selectedRecipe ? 'active' : ''}`}
              onClick={() => { setCurrentTab('home'); setSelectedRecipe(null); }}
            >
              <svg viewBox="0 0 24 24"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path><polyline points="9 22 9 12 15 12 15 22"></polyline></svg>
              <span>דף הבית</span>
            </button>
          </li>
          <li className="nav-item">
            <button 
              className={`nav-button ${currentTab === 'tried' || selectedRecipe ? 'active' : ''}`}
              onClick={() => { setCurrentTab('tried'); setSelectedRecipe(null); }}
            >
              <svg viewBox="0 0 24 24"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"></path></svg>
              <span>המתכונים המנצחים</span>
            </button>
          </li>
          <li className="nav-item">
            <button 
              className={`nav-button ${currentTab === 'untried' ? 'active' : ''}`}
              onClick={() => { setCurrentTab('untried'); setSelectedRecipe(null); }}
            >
              <svg viewBox="0 0 24 24"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"></path></svg>
              <span>מתכונים שלא ניסינו</span>
            </button>
          </li>
          <li className="nav-item">
            <button 
              className={`nav-button ${currentTab === 'planner' ? 'active' : ''}`}
              onClick={() => { setCurrentTab('planner'); setSelectedRecipe(null); }}
            >
              <svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><line x1="3" y1="10" x2="21" y2="10"></line></svg>
              <span>מחולל ארוחות</span>
            </button>
          </li>
        </nav>

        <div className="sidebar-footer">
          <button className="theme-toggle" onClick={toggleTheme}>
            <span>{theme === 'light' ? 'מצב כהה 🌙' : 'מצב בהיר ☀️'}</span>
          </button>
        </div>
      </aside>

      {/* Main Content Pane */}
      <main className="main-content">
        {/* TOP BAR */}
        <div className="top-bar">
          <h2>
            {selectedRecipe ? 'פרטי המתכון' : 
             currentTab === 'home' ? 'ברוכים הבאים' : 
             currentTab === 'tried' ? 'ספר המתכונים המאושרים' : 
             currentTab === 'untried' ? 'מתכונים ממקורות חיצוניים' : 
             'מחולל ארוחות משפחתי'}
          </h2>
          <div className="top-bar-actions" style={{ display: 'flex', gap: '12px' }}>
            {/* Show theme toggle on mobile top bar */}
            <button 
              className="theme-toggle" 
              onClick={toggleTheme} 
              style={{ display: 'none', padding: '8px 12px', width: 'auto' }}
            >
              <span>{theme === 'light' ? '🌙' : '☀️'}</span>
            </button>
          </div>
        </div>

        {/* 1. DYNAMIC RECIPE DETAIL VIEW */}
        {selectedRecipe ? (
          <div>
            <button className="back-btn" onClick={() => setSelectedRecipe(null)}>
              <svg viewBox="0 0 24 24"><line x1="19" y1="12" x2="5" y2="12"></line><polyline points="12 19 5 12 12 5"></polyline></svg>
              <span>חזרה לרשימה</span>
            </button>

            <div className="recipe-detail-container">
              {/* Main Content */}
              <div className="recipe-detail-main">
                <div className="recipe-detail-header">
                  <div className="recipe-meta-badges">
                    <span className={`badge ${selectedRecipe.not_tested ? 'primary' : 'success'}`}>
                      {selectedRecipe.not_tested ? 'עוד לא נוסה' : 'נוסה ואושר 👍'}
                    </span>
                    <span className="badge">
                      {categoryMap[selectedRecipe.raw_title] || 'כללי'}
                    </span>
                  </div>
                  <h2>{selectedRecipe.title}</h2>
                </div>

                {/* Ingredients Grid Section */}
                <div>
                  <h3 className="recipe-section-title">מצרכים</h3>
                  
                  {/* Group ingredients by section */}
                  {Array.from(new Set(selectedRecipe.ingredients.map(ing => ing.section))).map(sec => {
                    const secIngs = selectedRecipe.ingredients.filter(ing => ing.section === sec);
                    return (
                      <div key={sec} className={sec !== 'כללי' ? 'recipe-sub-section' : ''}>
                        {sec !== 'כללי' && (
                          <h4 className="recipe-sub-section-title">{sec}</h4>
                        )}
                        <ul className="ingredients-list">
                          {secIngs.map((ing, idx) => {
                            const isChecked = checkedIngredients.has(`${selectedRecipe.id}-${idx}-${ing.text}`);
                            return (
                              <li 
                                key={idx} 
                                className={`ingredient-item ${isChecked ? 'checked' : ''}`}
                                onClick={() => handleToggleIngredient(idx, ing.text)}
                              >
                                <div className="ingredient-checkbox">
                                  <svg viewBox="0 0 24 24"><polyline points="20 6 9 17 4 12"></polyline></svg>
                                </div>
                                <span className="ingredient-text">
                                  {scaleIngredientText(ing.text, quantityScale)}
                                </span>
                              </li>
                            );
                          })}
                        </ul>
                      </div>
                    );
                  })}
                </div>

                {/* Instructions Section */}
                {selectedRecipe.instructions && selectedRecipe.instructions.length > 0 && (
                  <div>
                    <h3 className="recipe-section-title">אופן ההכנה</h3>
                    <ul className="instructions-list">
                      {selectedRecipe.instructions.map((step, idx) => (
                        <li key={idx} className="instruction-step">
                          <div className="step-number">{idx + 1}</div>
                          <div className="step-text">{step.text}</div>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              {/* Sidebar Controls */}
              <div className="recipe-detail-sidebar">
                {/* Scaler Widget */}
                <div className="scaler-widget">
                  <h3>⚖️ שינוי כמויות דינמי</h3>
                  <p style={{ fontSize: '12px', color: 'var(--text-secondary)', lineHeight: '1.4' }}>
                    משנה באופן אוטומטי את כמויות המצרכים לפי גודל המנה הרצוי:
                  </p>
                  <div className="scaler-controls">
                    <button className="scaler-btn" onClick={() => setQuantityScale(p => Math.max(0.5, p - 0.5))}>-</button>
                    <span className="scaler-value">x{quantityScale}</span>
                    <button className="scaler-btn" onClick={() => setQuantityScale(p => p + 0.5)}>+</button>
                  </div>
                  {quantityScale !== 1 && (
                    <button 
                      className="back-btn" 
                      onClick={() => setQuantityScale(1)}
                      style={{ margin: '8px auto 0 auto', fontSize: '13px' }}
                    >
                      איפוס לכמות מקורית
                    </button>
                  )}
                </div>

                {/* Kitchen Timer Widget */}
                <div className="timer-widget">
                  <h3>
                    <svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 16 14"></polyline></svg>
                    <span>טיימר בישול ואפייה</span>
                  </h3>
                  
                  {timerTime > 0 ? (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                      <div className="timer-display">{formatTime(timerTime)}</div>
                      <div className="timer-controls">
                        <button className="timer-control-btn start" onClick={handlePauseTimer}>
                          {timerRunning ? 'עצור ⏸️' : 'המשך ▶️'}
                        </button>
                        <button className="timer-control-btn reset" onClick={handleResetTimer}>איפוס 🔄</button>
                      </div>
                    </div>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                      <div className="timer-inputs">
                        <div className="timer-input-group">
                          <label>דקות</label>
                          <input 
                            type="number" 
                            className="timer-input"
                            min="0"
                            max="180"
                            value={timerMin} 
                            onChange={(e) => setTimerMin(Math.max(0, parseInt(e.target.value) || 0))}
                          />
                        </div>
                        <div className="timer-input-group">
                          <label>שניות</label>
                          <input 
                            type="number" 
                            className="timer-input"
                            min="0"
                            max="59"
                            value={timerSec} 
                            onChange={(e) => setTimerSec(Math.max(0, Math.min(59, parseInt(e.target.value) || 0)))}
                          />
                        </div>
                      </div>
                      <button className="timer-control-btn start" onClick={handleStartTimer}>הפעל טיימר ⏱️</button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        ) : (
          /* MAIN TABS */
          <div>
            {/* TAB 1: HOME / DASHBOARD */}
            {currentTab === 'home' && (
              <div className="dashboard-grid">
                <div className="welcome-banner">
                  <div className="welcome-content">
                    <h3>ספר המתכונים המשפחתי</h3>
                    <p>
                      ברוכים הבאים לפורטל המתכונים המשותף שלנו! כאן תמצאו את כל המתכונים המנצחים שכבר ניסינו, לצד כל המתכונים החדשים שנוכל לחקור ולנסות יחד. בתיאבון!
                    </p>
                  </div>
                </div>

                {/* Stats Row */}
                <div className="stats-row">
                  <div className="stat-card" style={{ cursor: 'pointer' }} onClick={() => setCurrentTab('tried')}>
                    <div className="stat-icon">🎂</div>
                    <div className="stat-info">
                      <h4>מתכונים מאושרים</h4>
                      <p>{recipesData.filter(r => !r.not_tested).length}</p>
                    </div>
                  </div>
                  <div className="stat-card" style={{ cursor: 'pointer' }} onClick={() => setCurrentTab('tried')}>
                    <div className="stat-icon">🧪</div>
                    <div className="stat-info">
                      <h4>טרם נוסו (שלנו)</h4>
                      <p>{recipesData.filter(r => r.not_tested).length}</p>
                    </div>
                  </div>
                  <div className="stat-card" style={{ cursor: 'pointer' }} onClick={() => setCurrentTab('untried')}>
                    <div className="stat-icon">📚</div>
                    <div className="stat-info">
                      <h4>מתכונים ממקורות אחרים</h4>
                      <p>{otherRecipesData.reduce((acc, f) => acc + f.recipes.length, 0)}</p>
                    </div>
                  </div>
                </div>

                {/* Dashboard bottom layout */}
                <div className="dashboard-columns">
                  {/* Featured Recipe of the Day */}
                  {featuredRecipe && (
                    <div className="featured-recipe-card">
                      <span className="featured-badge">הצעת השף להיום 👨‍🍳</span>
                      <div className="featured-recipe-content">
                        <h3 className="featured-recipe-title">{featuredRecipe.title}</h3>
                        <p className="featured-recipe-text">
                          מתכון משפחתי מעולה ל{featuredRecipe.title}. 
                          המצרכים כוללים: {featuredRecipe.ingredients.slice(0, 4).map(i => i.text).join(', ')}...
                        </p>
                        <div className="recipe-meta-badges">
                          <span className="badge success">נוסה ואושר 👍</span>
                          <span className="badge">{categoryMap[featuredRecipe.raw_title] || 'כללי'}</span>
                        </div>
                        <button 
                          className="featured-action-btn"
                          onClick={() => {
                            setSelectedRecipe(featuredRecipe);
                            setQuantityScale(1);
                            setCheckedIngredients(new Set());
                          }}
                        >
                          <span>צפייה במתכון המלא</span>
                          <svg viewBox="0 0 24 24"><line x1="5" y1="12" x2="19" y2="12"></line><polyline points="12 5 19 12 12 19"></polyline></svg>
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Culinary Tips / Instructions */}
                  <div className="quick-info-box">
                    <h3>💡 טיפים למטבח המנצח</h3>
                    <div className="info-item">
                      <div className="info-bullet"></div>
                      <div className="info-text">
                        <h4>שינוי כמויות דינמי</h4>
                        <p>השתמשו בכלי שינוי הכמויות כשאתם מבשלים למשפחה גדולה או קטנה יותר - הכמויות יתעדכנו מיידית!</p>
                      </div>
                    </div>
                    <div className="info-item">
                      <div className="info-bullet"></div>
                      <div className="info-text">
                        <h4>סימון מצרכים שהוכנו</h4>
                        <p>לחצו על מצרך כדי לסמן אותו בקו - כך תדעו בדיוק מה כבר שמתם בקערה ומה חסר.</p>
                      </div>
                    </div>
                    <div className="info-item">
                      <div className="info-bullet"></div>
                      <div className="info-text">
                        <h4>טיימר בישול מובנה</h4>
                        <p>לא צריך לחפש את השעון! הפעילו את הטיימר ישירות מהאתר כדי לקבל התראת קול עדינה כשהאפייה מוכנה.</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 2: TRIED RECIPES */}
            {currentTab === 'tried' && (
              <div>
                <div className="search-filter-container">
                  {/* Search Bar */}
                  <div className="search-wrapper">
                    <input 
                      type="text" 
                      className="search-input"
                      placeholder="חפש מתכון לפי שם או רכיב..." 
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                    />
                    <svg className="search-icon-svg" viewBox="0 0 24 24"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>
                  </div>

                  {/* Categories Filter Tabs */}
                  <div className="categories-bar">
                    {['הכל', 'מתוקים ואפייה', 'מנות עיקריות', 'ארוחות קלות ומאפים', 'סלטים ומטבלים', 'פשטידות וירקות', 'משקאות'].map(cat => (
                      <button
                        key={cat}
                        className={`category-tab ${categoryFilter === cat ? 'active' : ''}`}
                        onClick={() => setCategoryFilter(cat)}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>
                </div>

                {filteredRecipes.length > 0 ? (
                  <div className="recipes-grid">
                    {filteredRecipes.map(recipe => (
                      <div 
                        key={recipe.id} 
                        className="recipe-card"
                        onClick={() => {
                          setSelectedRecipe(recipe);
                          setQuantityScale(1);
                          setCheckedIngredients(new Set());
                        }}
                      >
                        <span className={`badge ${recipe.not_tested ? 'primary' : 'success'}`} style={{ alignSelf: 'flex-start' }}>
                          {recipe.not_tested ? 'עוד לא נוסה' : 'נוסה ואושר 👍'}
                        </span>
                        <h3>{recipe.title}</h3>
                        
                        <div className="recipe-card-details">
                          <div className="detail-line">
                            <span style={{ fontSize: '16px' }}>🥗</span>
                            <span>{categoryMap[recipe.raw_title] || 'כללי'}</span>
                          </div>
                          <div className="detail-line">
                            <span style={{ fontSize: '16px' }}>📝</span>
                            <span>{recipe.ingredients.length} רכיבים</span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="empty-state">
                    <div className="empty-state-icon">🔍</div>
                    <h3>לא נמצאו מתכונים מתאימים</h3>
                    <p>נסו לשנות את מילת החיפוש או לבחור קטגוריה אחרת.</p>
                  </div>
                )}
              </div>
            )}

            {/* TAB 3: OTHER RECIPES (EXPLORER) */}
            {currentTab === 'untried' && (
              <div className="explorer-container">
                <p style={{ fontSize: '15px', color: 'var(--text-secondary)', lineHeight: '1.6' }}>
                  מתכונים מגוונים ממקורות חיצוניים שעדיין לא ניסינו! כאן תוכלו לנווט בתיקיות המקוריות ולפתוח את התמונות וקובצי ה-PDF ישירות בתוך האתר לצפייה מהירה:
                </p>

                {/* Folder Directory Navigation */}
                <div className="categories-tree">
                  {otherRecipesData.map(folder => (
                    <div 
                      key={folder.category} 
                      className={`folder-card ${selectedFolder === folder.category ? 'active' : ''}`}
                      onClick={() => setSelectedFolder(folder.category)}
                    >
                      <div className="folder-icon">
                        <svg viewBox="0 0 24 24"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"></path></svg>
                      </div>
                      <div className="folder-info">
                        <h3>{folder.category}</h3>
                        <p>{folder.recipes.length} פריטים</p>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Files display */}
                <div className="files-container">
                  <div className="files-header-bar">
                    <h3>תיקיית: {selectedFolder}</h3>
                  </div>

                  {activeFolderData.recipes.length > 0 ? (
                    <div className="files-grid">
                      {activeFolderData.recipes.map((file, idx) => (
                        <div 
                          key={idx} 
                          className="file-card"
                          onClick={() => setSelectedOtherFile(file)}
                        >
                          <div className={`file-icon-wrapper ${file.type}`}>
                            {file.type === 'image' ? (
                              <svg viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect><circle cx="8.5" cy="8.5" r="1.5"></circle><polyline points="21 15 16 10 5 21"></polyline></svg>
                            ) : (
                              <svg viewBox="0 0 24 24"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="16" y1="13" x2="8" y2="13"></line><line x1="16" y1="17" x2="8" y2="17"></line><polyline points="10 9 9 9 8 9"></polyline></svg>
                            )}
                          </div>
                          <div className="file-info">
                            <h4>{file.name}</h4>
                            <p>{file.type === 'image' ? 'תמונה 📷' : 'מסמך PDF 📄'}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="empty-state">
                      <div className="empty-state-icon">📁</div>
                      <h3>התיקייה ריקה</h3>
                      <p>אין קבצים בתיקייה זו.</p>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* TAB 4: MEAL PLANNER */}
            {currentTab === 'planner' && (
              <div className="planner-container">
                {/* Controls Box */}
                <div className="planner-controls-box">
                  <h3>🎯 מה אוכלים היום?</h3>
                  <p style={{ fontSize: '14px', color: 'var(--text-secondary)', lineHeight: '1.5' }}>
                    סמן את הקטגוריות שתרצה לשלב בארוחה, ומחולל הארוחות יציע לך תפריט ארוחה אקראי מתוך רשימת המתכונים המאושרים והמנצחים שלנו!
                  </p>

                  <div className="planner-checkboxes">
                    {Object.keys(plannerSelectedCategories).map(cat => (
                      <label key={cat} className="planner-checkbox-item">
                        <input 
                          type="checkbox"
                          checked={plannerSelectedCategories[cat]}
                          onChange={() => handlePlannerCheckboxToggle(cat)}
                        />
                        <span>{cat}</span>
                      </label>
                    ))}
                  </div>

                  <button className="generate-btn" onClick={handleGenerateMealPlan}>
                    <svg viewBox="0 0 24 24"><path d="M21.5 2v6h-6M21.34 15.57a10 10 0 1 1-.57-8.38l5.67-5.67"></path></svg>
                    <span>חולל ארוחה מנצחת 🍽️</span>
                  </button>
                </div>

                {/* Results Box */}
                <div className="planner-results-box">
                  <h3>🥗 התפריט המוצע עבורכם</h3>
                  {generatedMenu ? (
                    <div className="generated-menu">
                      {generatedMenu.map((item, idx) => (
                        <div key={idx} className="menu-item-row">
                          <div className="menu-item-details">
                            <h4>{item.category}</h4>
                            <p>{item.recipe.title}</p>
                          </div>
                          <button 
                            className="view-menu-recipe-btn"
                            onClick={() => {
                              setSelectedRecipe(item.recipe);
                              setQuantityScale(1);
                              setCheckedIngredients(new Set());
                            }}
                          >
                            צפייה במתכון 🔍
                          </button>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="empty-state" style={{ height: '100%', border: 'none', boxShadow: 'none', padding: '40px 0' }}>
                      <div className="empty-state-icon" style={{ fontSize: '60px' }}>🍽️</div>
                      <h3>הארוחה שלכם עוד לא מוכנה...</h3>
                      <p>בחרו קטגוריות מצד ימין ולחצו על הכפתור כדי לחולל תפריט שלם!</p>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </main>

      {/* OTHER FILE LIGHTBOX / PDF MODAL */}
      {selectedOtherFile && (
        <div className="modal-overlay" onClick={() => setSelectedOtherFile(null)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>{selectedOtherFile.name}</h3>
              <button className="close-btn" onClick={() => setSelectedOtherFile(null)}>
                <svg viewBox="0 0 24 24"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
              </button>
            </div>
            
            <div className="modal-body">
              {selectedOtherFile.type === 'image' ? (
                <img 
                  src={selectedOtherFile.path} 
                  alt={selectedOtherFile.name} 
                  className="lightbox-image" 
                />
              ) : (
                <iframe 
                  src={selectedOtherFile.path} 
                  title={selectedOtherFile.name} 
                  className="pdf-viewer-frame" 
                />
              )}
            </div>

            <div className="modal-actions">
              <a 
                href={selectedOtherFile.path} 
                download={selectedOtherFile.filename}
                className="modal-btn primary"
                style={{ textDecoration: 'none' }}
              >
                <svg viewBox="0 0 24 24"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="7 10 12 15 17 10"></polyline><line x1="12" y1="15" x2="12" y2="3"></line></svg>
                <span>הורדת קובץ</span>
              </a>
              <button className="modal-btn secondary" onClick={() => setSelectedOtherFile(null)}>סגירה</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
