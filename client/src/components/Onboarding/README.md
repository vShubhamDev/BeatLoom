# BeatLoom Onboarding Components

## Components Created

### 1. RoomSetupModal (`src/components/Onboarding/RoomSetupModal.jsx`)
First-time user modal for room creation/joining.

**Features:**
- Auto-generated room code display
- Copy code button with feedback
- QR code preview (clickable to enlarge)
- Share link button
- Join existing room with validation
- Skip option

### 2. DashboardTutorial (`src/components/Onboarding/DashboardTutorial.jsx`)
Interactive tutorial using react-joyride.

**4 Tutorial Steps:**
1. Welcome - Introduction to BeatLoom
2. Room Code - Explains room sharing
3. Sharing Options - QR code and link sharing
4. Add Music - YouTube link input

### 3. TutorialHelpButton (`src/components/Onboarding/TutorialHelpButton.jsx`)
Floating "?" help button to restart tutorial.

### 4. EmptyStateEnhanced (`src/components/Onboarding/EmptyStateEnhanced.jsx`)
Improved empty queue state with animations.

---

## localStorage Keys

| Key | Type | Description | Set When |
|-----|------|-------------|----------|
| `hasCompletedRoomSetup` | `"true"` | Room setup modal completed | User clicks "Get Started", "Join Room", or "Skip" |
| `hasSeenTutorial` | `"true"` | Tutorial completed | User finishes or skips tutorial |

---

## Dashboard Integration

The following data attributes are required on dashboard elements for the tutorial:

```jsx
// Room code display
<div data-tutorial="room-code">...</div>

// Share options dropdown
<div data-tutorial="share-options">...</div>

// YouTube input
<div data-tutorial="youtube-input">...</div>
```

### Integration Code (already added to page.jsx)

```jsx
import { 
    RoomSetupModal, 
    DashboardTutorial, 
    TutorialHelpButton,
    EmptyStateEnhanced 
} from "../../components/Onboarding";

// In component state
const [runTutorial, setRunTutorial] = useState(false);

// At end of JSX, before closing div
<RoomSetupModal 
    onComplete={(code) => {
        console.log("Room setup complete:", code);
        setTimeout(() => setRunTutorial(true), 500);
    }}
    onSkip={() => console.log("Room setup skipped")}
    existingRoomCode="BLM247"
/>
<DashboardTutorial 
    run={runTutorial}
    onComplete={(finished) => {
        setRunTutorial(false);
        console.log("Tutorial completed:", finished);
    }}
/>
<TutorialHelpButton 
    onStartTutorial={() => setRunTutorial(true)}
/>
```

---

## Dependencies Added

```json
{
  "react-joyride": "^2.9.3",
  "qrcode.react": "^4.2.0"
}
```

---

## Color Theme Used

- Primary Green: `#ef4444` / `#1DB954`
- Background: `#121212` / `#1e1e1e`
- Text: `#ffffff` / `#b3b3b3`
- Border: `white/10` (10% white opacity)

---

## Reset Onboarding (for testing)

```javascript
// In browser console
localStorage.removeItem('hasCompletedRoomSetup');
localStorage.removeItem('hasSeenTutorial');
location.reload();
```

Or use the TutorialHelpButton's "Reset Onboarding" option.
