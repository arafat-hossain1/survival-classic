using UnityEngine;
using System.Collections.Generic;

public class GameManager : MonoBehaviour
{
    [SerializeField] private int botCount = 15;
    [SerializeField] private GameObject playerPrefab;
    [SerializeField] private GameObject botPrefab;
    [SerializeField] private ArenaController arenaController;
    
    private PlayerController mainPlayer;
    private List<BotController> activeBots = new List<BotController>();
    public List<PlayerController> activePlayers = new List<PlayerController>(); // For caching
    private int playersAlive = 0;
    private float gameTimer = 0f;
    private bool gameEnded = false;
    
    public static GameManager instance { get; private set; }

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
        InitializeGame();
    }

    private void Update()
    {
        if (gameEnded) return;
        
        gameTimer += Time.deltaTime;
        
        // Check win conditions
        CheckWinCondition();
    }

    private void InitializeGame()
    {
        // Spawn main player
        mainPlayer = Instantiate(playerPrefab, Vector3.zero, Quaternion.identity).GetComponent<PlayerController>();
        mainPlayer.gameObject.tag = "Player";
        playersAlive = 1;
        activePlayers.Add(mainPlayer); // Cache player reference
        
        // Spawn bots
        for (int i = 0; i < botCount; i++)
        {
            Vector2 randomSpawn = Random.insideUnitCircle * 30f;
            BotController bot = Instantiate(botPrefab, randomSpawn, Quaternion.identity).GetComponent<BotController>();
            activeBots.Add(bot);
            playersAlive++;
        }
    }

    public void OnPlayerDeath(PlayerController player)
    {
        playersAlive--;
        
        if (player == mainPlayer)
        {
            EndGame(false); // Player lost
        }
    }

    public void OnBotDeath(BotController bot)
    {
        activeBots.Remove(bot);
        playersAlive--;
        
        if (mainPlayer != null && mainPlayer.IsAlive)
        {
            mainPlayer.GetComponent<AbilityManager>()?.AddKill();
        }
        
        if (playersAlive <= 1)
        {
            EndGame(true); // Player won (last alive)
        }
    }

    private void CheckWinCondition()
    {
        // Timer ended
        if (arenaController.IsGameEnded())
        {
            EndGame(true);
        }
    }

    private void EndGame(bool playerWon)
    {
        gameEnded = true;
        
        if (playerWon)
        {
            float finalMass = mainPlayer != null ? mainPlayer.Mass : 0;
            Debug.Log($"GAME OVER - PLAYER WON! Final Mass: {finalMass}");
            UIManager.instance?.ShowGameOver(true, finalMass);
        }
        else
        {
            Debug.Log("GAME OVER - PLAYER LOST!");
            
            // Find highest mass survivor
            float maxMass = 0;
            foreach (BotController bot in activeBots)
            {
                if (bot.IsAlive && bot.Mass > maxMass)
                {
                    maxMass = bot.Mass;
                }
            }
            
            UIManager.instance?.ShowGameOver(false, maxMass);
        }
    }

    public int GetPlayersAlive()
    {
        return Mathf.Max(playersAlive, 0);
    }

    public float GetGameTimer()
    {
        return gameTimer;
    }

    public PlayerController GetMainPlayer()
    {
        return mainPlayer;
    }

    public List<BotController> GetActiveBots()
    {
        return activeBots;
    }
}
