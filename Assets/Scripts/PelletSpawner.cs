using UnityEngine;

public class PelletSpawner : MonoBehaviour
{
    [SerializeField] private GameObject pelletPrefab;
    [SerializeField] private int maxPellets = 100;
    [SerializeField] private float spawnRadius = 40f;
    [SerializeField] private float spawnTick = 0.2f;
    
    private float spawnTimer = 0f;
    private int currentPelletCount = 0;

    private void Update()
    {
        if (currentPelletCount < maxPellets)
        {
            spawnTimer += Time.deltaTime;
            
            if (spawnTimer >= spawnTick)
            {
                SpawnPellet();
                spawnTimer = 0f;
            }
        }
    }

    private void SpawnPellet()
    {
        Vector2 randomPos = Random.insideUnitCircle * spawnRadius;
        GameObject pellet = Instantiate(pelletPrefab, randomPos, Quaternion.identity);
        pellet.tag = "Pellet";
        currentPelletCount++;
        
        // Track destruction
        pellet.name = "Pellet_" + currentPelletCount;
    }

    public void OnPelletDestroyed()
    {
        currentPelletCount = Mathf.Max(0, currentPelletCount - 1);
    }
}
