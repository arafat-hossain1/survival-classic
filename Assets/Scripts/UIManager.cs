using UnityEngine;
using UnityEngine.UI;
using TMPro;

public class UIManager : MonoBehaviour
{
    [SerializeField] private TextMeshProUGUI massText;
    [SerializeField] private TextMeshProUGUI timerText;
    [SerializeField] private TextMeshProUGUI playersAliveText;
    [SerializeField] private Image shieldCooldownImage;
    [SerializeField] private Image freezeCooldownImage;
    [SerializeField] private Image invisCooldownImage;
    [SerializeField] private GameObject gameOverPanel;
    [SerializeField] private TextMeshProUGUI gameOverText;
    [SerializeField] private Button restartButton;
    
    private PlayerController mainPlayer;
    private AbilityManager abilityManager;
    private GameManager gameManager;
    private ArenaController arenaController;
    
    public static UIManager instance { get; private set; }

    private void Awake()
    {
        if (instance != null && instance != this)
        {
            Destroy(gameObject);
        }
        instance = this;
    }

    private void Start()
    {
        mainPlayer = GameManager.instance?.GetMainPlayer();
        gameManager = GameManager.instance;
        arenaController = FindObjectOfType<ArenaController>();
        
        if (mainPlayer != null)
        {
            abilityManager = mainPlayer.GetComponent<AbilityManager>();
        }
        
        if (restartButton != null)
        {
            restartButton.onClick.AddListener(RestartGame);
        }
        
        if (gameOverPanel != null)
        {
            gameOverPanel.SetActive(false);
        }
    }

    private void Update()
    {
        UpdateMassDisplay();
        UpdateTimerDisplay();
        UpdatePlayersAliveDisplay();
        UpdateAbilityCooldowns();
    }

    private void UpdateMassDisplay()
    {
        if (mainPlayer != null && massText != null)
        {
            massText.text = $"Mass: {mainPlayer.Mass:F1}";
        }
    }

    private void UpdateTimerDisplay()
    {
        if (arenaController != null && timerText != null)
        {
            float timeRemaining = arenaController.GetTimeRemaining();
            int minutes = (int)(timeRemaining / 60);
            int seconds = (int)(timeRemaining % 60);
            timerText.text = $"Time: {minutes:00}:{seconds:00}";
        }
    }

    private void UpdatePlayersAliveDisplay()
    {
        if (gameManager != null && playersAliveText != null)
        {
            playersAliveText.text = $"Players: {gameManager.GetPlayersAlive()}";
        }
    }

    private void UpdateAbilityCooldowns()
    {
        if (abilityManager == null) return;
        
        UpdateCooldownImage(shieldCooldownImage, AbilityManager.AbilityType.Shield);
        UpdateCooldownImage(freezeCooldownImage, AbilityManager.AbilityType.Freeze);
        UpdateCooldownImage(invisCooldownImage, AbilityManager.AbilityType.Invisibility);
    }

    private void UpdateCooldownImage(Image cooldownImage, AbilityManager.AbilityType abilityType)
    {
        if (cooldownImage == null) return;
        
        float cooldown = abilityManager.GetAbilityCooldown(abilityType);
        float maxCooldown = 15f; // Default max cooldown
        
        cooldownImage.fillAmount = cooldown / maxCooldown;
        cooldownImage.color = cooldown > 0 ? Color.red : Color.green;
    }

    public void ShowGameOver(bool playerWon, float finalMass)
    {
        if (gameOverPanel != null)
        {
            gameOverPanel.SetActive(true);
            
            if (gameOverText != null)
            {
                if (playerWon)
                {
                    gameOverText.text = $"🎉 YOU WIN!\nFinal Mass: {finalMass:F1}";
                }
                else
                {
                    gameOverText.text = $"💀 GAME OVER\nHighest Mass: {finalMass:F1}";
                }
            }
        }
    }

    private void RestartGame()
    {
        Time.timeScale = 1f;
        UnityEngine.SceneManagement.SceneManager.LoadScene(
            UnityEngine.SceneManagement.SceneManager.GetActiveScene().name
        );
    }
}
