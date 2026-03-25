using UnityEngine;
using System.Collections.Generic;

public class AbilityManager : MonoBehaviour
{
    public enum AbilityType
    {
        Shield,
        Freeze,
        Invisibility
    }

    [System.Serializable]
    public class Ability
    {
        public AbilityType type;
        public float duration = 3f;
        public float cooldown = 10f;
        public float massCost = 5f;
        
        [HideInInspector] public float timeRemaining = 0f;
        [HideInInspector] public float cooldownRemaining = 0f;
        [HideInInspector] public bool isActive = false;
    }

    [SerializeField] private List<Ability> abilities = new List<Ability>();
    
    private PlayerController playerController;
    private SpriteRenderer spriteRenderer;
    private CircleCollider2D circleCollider;
    private int killStreak = 0;
    private float glowIntensity = 1f;

    private void Start()
    {
        playerController = GetComponent<PlayerController>();
        spriteRenderer = GetComponent<SpriteRenderer>();
        circleCollider = GetComponent<CircleCollider2D>();
        
        // Initialize abilities
        abilities.Add(new Ability { type = AbilityType.Shield, duration = 3f, cooldown = 15f, massCost = 8f });
        abilities.Add(new Ability { type = AbilityType.Freeze, duration = 1f, cooldown = 12f, massCost = 6f });
        abilities.Add(new Ability { type = AbilityType.Invisibility, duration = 4f, cooldown = 20f, massCost = 10f });
    }

    private void Update()
    {
        // Update ability timers
        foreach (Ability ability in abilities)
        {
            if (ability.isActive)
            {
                ability.timeRemaining -= Time.deltaTime;
                if (ability.timeRemaining <= 0)
                {
                    DeactivateAbility(ability.type);
                }
            }
            
            if (ability.cooldownRemaining > 0)
            {
                ability.cooldownRemaining -= Time.deltaTime;
            }
        }
        
        // Update kill streak glow
        UpdateKillStreakGlow();
        
        // Handle input
        if (Input.GetKey(KeyCode.S))
            ActivateAbility(AbilityType.Shield);
        if (Input.GetKey(KeyCode.F))
            ActivateAbility(AbilityType.Freeze);
        if (Input.GetKey(KeyCode.I))
            ActivateAbility(AbilityType.Invisibility);
    }

    public void ActivateAbility(AbilityType type)
    {
        Ability ability = GetAbilityByType(type);
        if (ability == null) return;
        
        if (ability.isActive || ability.cooldownRemaining > 0) return;
        if (playerController.Mass < ability.massCost) return;
        
        ability.isActive = true;
        ability.timeRemaining = ability.duration;
        ability.cooldownRemaining = ability.cooldown;
        playerController.TakeDamage(ability.massCost);
        
        ApplyAbilityEffect(type);
    }

    private void DeactivateAbility(AbilityType type)
    {
        Ability ability = GetAbilityByType(type);
        if (ability == null) return;
        
        ability.isActive = false;
        RemoveAbilityEffect(type);
    }

    private void ApplyAbilityEffect(AbilityType type)
    {
        switch (type)
        {
            case AbilityType.Shield:
                // Invincible mode
                circleCollider.enabled = false;
                break;
            
            case AbilityType.Freeze:
                // Freeze nearby enemies
                FreezeNearbyEnemies();
                break;
            
            case AbilityType.Invisibility:
                // Make invisible
                spriteRenderer.color = new Color(1, 1, 1, 0.3f);
                break;
        }
    }

    private void RemoveAbilityEffect(AbilityType type)
    {
        switch (type)
        {
            case AbilityType.Shield:
                circleCollider.enabled = true;
                break;
            
            case AbilityType.Freeze:
                // Effects already applied
                break;
            
            case AbilityType.Invisibility:
                spriteRenderer.color = new Color(1, 1, 1, 1f);
                break;
        }
    }

    private void FreezeNearbyEnemies()
    {
        Collider2D[] nearbyObjects = Physics2D.OverlapCircleAll(transform.position, 15f);
        
        foreach (Collider2D obj in nearbyObjects)
        {
            BotController bot = obj.GetComponent<BotController>();
            if (bot != null && bot.gameObject != gameObject)
            {
                // Apply freeze (we'd need a FreezeState in BotController)
                // For now, just slow them
                bot.TakeDamage(2f);
            }
        }
    }

    public void AddKill()
    {
        killStreak++;
        glowIntensity = Mathf.Min(killStreak * 0.2f + 1f, 3f);
    }

    public void ResetKillStreak()
    {
        killStreak = 0;
        glowIntensity = 1f;
    }

    private void UpdateKillStreakGlow()
    {
        if (killStreak > 0)
        {
            Color currentColor = spriteRenderer.color;
            currentColor.r = Mathf.Min(glowIntensity, 1f);
            spriteRenderer.color = currentColor;
        }
    }

    private Ability GetAbilityByType(AbilityType type)
    {
        return abilities.Find(a => a.type == type);
    }

    public bool IsAbilityActive(AbilityType type)
    {
        Ability ability = GetAbilityByType(type);
        return ability != null && ability.isActive;
    }

    public float GetAbilityCooldown(AbilityType type)
    {
        Ability ability = GetAbilityByType(type);
        return ability != null ? ability.cooldownRemaining : 0f;
    }
}
