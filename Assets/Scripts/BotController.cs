using UnityEngine;

public class BotController : MonoBehaviour
{
    [SerializeField] private float mass = 10f;
    [SerializeField] private float moveSpeed = 3f;
    [SerializeField] private float scalePerMass = 0.02f;
    [SerializeField] private float seekRadius = 10f;
    [SerializeField] private float visionRadius = 15f;
    
    private Rigidbody2D rb;
    private CircleCollider2D circleCollider;
    private Vector2 moveDirection = Vector2.zero;
    private float decisionTimer = 0f;
    private float decisionInterval = 1f;
    private bool isAlive = true;
    
    // Cache for physics queries - reduces expensive OverlapCircleAll calls
    private Collider2D[] cachedNearby;
    private float queryUpdateTimer = 0f;
    private const float QUERY_UPDATE_INTERVAL = 0.5f; // Update cache every 0.5 seconds
    
    public float Mass => mass;
    public bool IsAlive => isAlive;

    private void Start()
    {
        rb = GetComponent<Rigidbody2D>();
        circleCollider = GetComponent<CircleCollider2D>();
        gameObject.tag = "Bot";
        UpdateScale();
    }

    private void Update()
    {
        if (!isAlive) return;
        
        decisionTimer += Time.deltaTime;
        queryUpdateTimer += Time.deltaTime;
        
        // Update physics query cache less frequently to reduce overhead
        if (queryUpdateTimer >= QUERY_UPDATE_INTERVAL)
        {
            cachedNearby = Physics2D.OverlapCircleAll(transform.position, visionRadius);
            queryUpdateTimer = 0f;
        }
        
        if (decisionTimer >= decisionInterval)
        {
            DecideAction();
            decisionTimer = 0f;
        }
    }

    private void FixedUpdate()
    {
        if (!isAlive) return;
        
        rb.velocity = moveDirection * moveSpeed;
    }

    private void DecideAction()
    {
        // Priority: Chase smaller players > Seek pellets > Random wander
        
        PlayerController smallerPlayer = FindSmallerPlayer();
        if (smallerPlayer != null)
        {
            SeekTarget(smallerPlayer.transform.position);
            return;
        }
        
        Collider2D pellet = FindNearestPellet();
        if (pellet != null)
        {
            SeekTarget(pellet.transform.position);
            return;
        }
        
        // Random wander
        if (Random.value > 0.7f)
        {
            moveDirection = Random.insideUnitCircle.normalized;
        }
    }

    private PlayerController FindSmallerPlayer()
    {
        // Use cached nearby objects instead of querying every time
        if (cachedNearby == null) return null;
        
        foreach (Collider2D obj in cachedNearby)
        {
            if (obj.CompareTag("Player") || obj.CompareTag("Bot"))
            {
                PlayerController player = obj.GetComponent<PlayerController>();
                BotController bot = obj.GetComponent<BotController>();
                
                float otherMass = player != null ? player.Mass : (bot != null ? bot.Mass : 0);
                
                if (otherMass > 0 && otherMass < mass && obj.gameObject != gameObject)
                {
                    return player;
                }
            }
        }
        
        return null;
    }

    private Collider2D FindNearestPellet()
    {
        // Use cached nearby objects instead of querying every time
        if (cachedNearby == null) return null;
        
        Collider2D nearest = null;
        float minDistance = seekRadius;
        
        foreach (Collider2D pellet in cachedNearby)
        {
            if (pellet.CompareTag("Pellet"))
            {
                float distance = Vector2.Distance(transform.position, pellet.transform.position);
                if (distance < minDistance)
                {
                    minDistance = distance;
                    nearest = pellet;
                }
            }
        }
        
        return nearest;
    }

    private void SeekTarget(Vector2 targetPos)
    {
        moveDirection = ((targetPos) - rb.position).normalized;
    }

    public void GrowFromPellet(float pelletMass)
    {
        mass += pelletMass * 1.2f;
        moveSpeed = Mathf.Lerp(3.5f, 1.5f, Mathf.Min(mass / 100f, 0.5f));
        UpdateScale();
    }

    public void EatPlayer(PlayerController other)
    {
        if (mass <= other.Mass) return;
        
        mass += other.Mass * 0.8f;
        UpdateScale();
        other.Die();
    }

    public void TakeDamage(float damageAmount)
    {
        mass -= damageAmount;
        UpdateScale();
        
        if (mass <= 0)
            Die();
    }

    public void Die()
    {
        isAlive = false;
        gameObject.SetActive(false);
    }

    private void UpdateScale()
    {
        float newScale = Mathf.Sqrt(mass) * scalePerMass;
        transform.localScale = new Vector3(newScale, newScale, 1f);
        circleCollider.radius = newScale / 2f;
    }

    private void OnTriggerEnter2D(Collider2D collision)
    {
        if (!isAlive) return;
        
        if (collision.CompareTag("Pellet"))
        {
            GrowFromPellet(1f);
            Destroy(collision.gameObject);
        }
    }
}
