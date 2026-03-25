using UnityEngine;

public class PlayerController : MonoBehaviour
{
    [SerializeField] private float moveSpeed = 5f;
    [SerializeField] private float mass = 10f;
    [SerializeField] private float growthRate = 1.2f;
    [SerializeField] private float scalePerMass = 0.02f;
    
    private Rigidbody2D rb;
    private Vector2 moveDirection = Vector2.zero;
    private CircleCollider2D circleCollider;
    private SpriteRenderer spriteRenderer;
    
    public float Mass => mass;
    public bool IsAlive { get; set; } = true;

    private void Start()
    {
        rb = GetComponent<Rigidbody2D>();
        circleCollider = GetComponent<CircleCollider2D>();
        spriteRenderer = GetComponent<SpriteRenderer>();
        
        UpdateScale();
    }

    private void Update()
    {
        if (!IsAlive) return;
        
        // Get input from mouse/touch
        Vector3 mousePos = Input.mousePosition;
        mousePos = Camera.main.ScreenToWorldPoint(mousePos);
        moveDirection = (new Vector2(mousePos.x, mousePos.y) - rb.position).normalized;
    }

    private void FixedUpdate()
    {
        if (!IsAlive) return;
        
        // Move toward target
        rb.velocity = moveDirection * moveSpeed;
    }

    public void GrowFromPellet(float pelletMass)
    {
        mass += pelletMass * growthRate;
        moveSpeed = Mathf.Lerp(5f, 2f, Mathf.Min(mass / 100f, 0.5f)); // Slower as bigger
        UpdateScale();
    }

    public void EatPlayer(PlayerController other)
    {
        if (other.mass > mass) return;
        
        float absorbedMass = other.mass * 0.8f;
        mass += absorbedMass;
        UpdateScale();
        
        // Death event
        other.Die();
    }

    public void Dash(float cost = 0.1f)
    {
        if (mass * cost < 1f) return;
        
        mass -= mass * cost;
        rb.velocity = moveDirection * moveSpeed * 3f;
        UpdateScale();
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
        IsAlive = false;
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
        if (!IsAlive) return;
        
        // Pellet collision
        if (collision.CompareTag("Pellet"))
        {
            GrowFromPellet(1f);
            Destroy(collision.gameObject);
        }
        
        // Player collision
        if (collision.CompareTag("Player"))
        {
            PlayerController other = collision.GetComponent<PlayerController>();
            if (other != null && mass > other.mass)
            {
                EatPlayer(other);
            }
        }
    }
}
