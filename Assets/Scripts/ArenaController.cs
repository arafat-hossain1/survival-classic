using UnityEngine;

public class ArenaController : MonoBehaviour
{
    [SerializeField] private float initialRadius = 50f;
    [SerializeField] private float finalRadius = 5f;
    [SerializeField] private float shrinkDuration = 300f; // 5 minutes
    [SerializeField] private float damageOutsideZone = 0.5f;
    [SerializeField] private float damageTickRate = 0.5f;
    
    private CircleCollider2D arenaCollider;
    private float currentRadius;
    private float elapsedTime = 0f;
    private float damageTimer = 0f;

    private void Start()
    {
        arenaCollider = GetComponent<CircleCollider2D>();
        currentRadius = initialRadius;
        arenaCollider.radius = currentRadius;
    }

    private void Update()
    {
        elapsedTime += Time.deltaTime;
        
        // Calculate shrink progress (linear)
        float shrinkProgress = Mathf.Clamp01(elapsedTime / shrinkDuration);
        currentRadius = Mathf.Lerp(initialRadius, finalRadius, shrinkProgress);
        
        // Update collider
        arenaCollider.radius = currentRadius;
        
        // Handle damage to players outside
        damageTimer += Time.deltaTime;
        if (damageTimer >= damageTickRate)
        {
            ApplyDamageOutsideZone();
            damageTimer = 0f;
        }
    }

    private void ApplyDamageOutsideZone()
    {
        // Use cached references instead of expensive FindObjectsOfType
        GameManager manager = GameManager.instance;
        if (manager == null) return;
        
        // Apply damage to cached players
        foreach (PlayerController player in manager.activePlayers)
        {
            if (player == null || !player.IsAlive) continue;
            
            float distToCenter = Vector2.Distance(player.transform.position, transform.position);
            if (distToCenter > currentRadius)
            {
                player.TakeDamage(damageOutsideZone);
            }
        }
        
        // Apply damage to cached bots
        foreach (BotController bot in manager.GetActiveBots())
        {
            if (bot == null || !bot.IsAlive) continue;
            
            float distToCenter = Vector2.Distance(bot.transform.position, transform.position);
            if (distToCenter > currentRadius)
            {
                bot.TakeDamage(damageOutsideZone);
            }
        }
    }

    public float GetCurrentRadius()
    {
        return currentRadius;
    }

    public bool IsGameEnded()
    {
        return elapsedTime >= shrinkDuration;
    }
    
    public float GetTimeRemaining()
    {
        return Mathf.Max(0, shrinkDuration - elapsedTime);
    }
}
