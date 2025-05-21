
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { fetchLeaderboard, getLeaderboardCount, UserProfile } from '../lib/supabase';
import { Trophy, Clock } from 'lucide-react';
import { toast } from "@/hooks/use-toast";
import { 
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import { format } from 'date-fns';

interface LeaderboardTableProps {
  currentUserId: string | null;
}

export default function LeaderboardTable({ currentUserId }: LeaderboardTableProps) {
  const [leaderboardData, setLeaderboardData] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [totalPlayers, setTotalPlayers] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [playersPerPage, setPlayersPerPage] = useState(10);
  const navigate = useNavigate();

  // Calculate total pages
  const totalPages = Math.max(1, Math.ceil(totalPlayers / playersPerPage));

  useEffect(() => {
    const fetchLeaderboardData = async () => {
      try {
        setLoading(true);
        
        // Get total count for pagination
        const count = await getLeaderboardCount();
        setTotalPlayers(count);
        
        // Fetch data for current page
        const data = await fetchLeaderboard(currentPage, playersPerPage);
        
        // Log the fetched data for debugging
        console.log(`Leaderboard data fetched (page ${currentPage}/${totalPages}):`, data);
        console.log('Scores:', data.map(user => ({ 
          username: user.username, 
          score: user.score,
          current_level: user.current_level,
          completed: user.quiz_completed
        })));
        
        // Ensure all scores are capped at 50
        const normalizedData = data.map(user => ({
          ...user,
          score: Math.min(user.score || 0, 50)
        }));
        
        setLeaderboardData(normalizedData);
      } catch (error) {
        console.error('Error fetching leaderboard:', error);
        toast({
          title: "Error",
          description: "Failed to load leaderboard data"
        });
      } finally {
        setLoading(false);
      }
    };
    
    fetchLeaderboardData();
  }, [currentPage, playersPerPage, totalPages]);
  
  // Function to handle clicking on a user row
  const handleRowClick = (userId: string) => {
    if (currentUserId) { // Only navigate if user is logged in
      navigate(`/user/${userId}`);
    }
  };

  // Function to handle page change
  const handlePageChange = (newPage: number) => {
    if (newPage >= 1 && newPage <= totalPages) {
      setCurrentPage(newPage);
    }
  };
  
  // Generate pagination numbers
  const generatePaginationItems = () => {
    const items = [];
    const maxVisiblePages = 5; // Maximum number of page links to show
    
    // Always show first page
    items.push(
      <PaginationItem key="page-1">
        <PaginationLink
          isActive={currentPage === 1}
          onClick={() => handlePageChange(1)}
        >
          1
        </PaginationLink>
      </PaginationItem>
    );
    
    // Add ellipsis if needed
    if (currentPage > 3) {
      items.push(
        <PaginationItem key="ellipsis-1">
          <PaginationEllipsis />
        </PaginationItem>
      );
    }
    
    // Add pages around current page
    for (let i = Math.max(2, currentPage - 1); i <= Math.min(totalPages - 1, currentPage + 1); i++) {
      if (i > 1 && i < totalPages) {
        items.push(
          <PaginationItem key={`page-${i}`}>
            <PaginationLink
              isActive={currentPage === i}
              onClick={() => handlePageChange(i)}
            >
              {i}
            </PaginationLink>
          </PaginationItem>
        );
      }
    }
    
    // Add ellipsis if needed
    if (currentPage < totalPages - 2 && totalPages > 3) {
      items.push(
        <PaginationItem key="ellipsis-2">
          <PaginationEllipsis />
        </PaginationItem>
      );
    }
    
    // Always show last page if there is more than one page
    if (totalPages > 1) {
      items.push(
        <PaginationItem key={`page-${totalPages}`}>
          <PaginationLink
            isActive={currentPage === totalPages}
            onClick={() => handlePageChange(totalPages)}
          >
            {totalPages}
          </PaginationLink>
        </PaginationItem>
      );
    }
    
    return items;
  };
  
  if (loading) {
    return (
      <div className="w-full">
        <div className="animate-pulse space-y-4">
          {[...Array(playersPerPage)].map((_, i) => (
            <div key={i} className="h-14 bg-gray-200 dark:bg-gray-800 rounded"></div>
          ))}
        </div>
      </div>
    );
  }
  
  if (leaderboardData.length === 0) {
    return (
      <div className="text-center py-6 bg-secondary/10 rounded-lg">
        <p className="text-lg text-muted-foreground">No leaderboard data available yet.</p>
        <p className="text-sm">Be the first to complete the quiz!</p>
      </div>
    );
  }
  
  // Calculate the global rank for each user based on the current page and players per page
  const startRank = (currentPage - 1) * playersPerPage;
  
  return (
    <div className="space-y-4">
      <div className="overflow-x-auto">
        <Table>
          <TableCaption>
            Leaderboard shows accumulated scores from all completed levels (max 50 points)
            {totalPlayers > 0 && (
              <span className="block text-xs mt-1">
                Showing players {startRank + 1}-{Math.min(startRank + leaderboardData.length, totalPlayers)} 
                of {totalPlayers}
              </span>
            )}
          </TableCaption>
          <TableHeader>
            <TableRow>
              <TableHead>Rank</TableHead>
              <TableHead>Player</TableHead>
              <TableHead className="text-right">Score (out of 50)</TableHead>
              <TableHead className="text-right">Status</TableHead>
              <TableHead className="text-right">Completed At</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {leaderboardData.map((user, index) => {
              const isCurrentUser = user.id === currentUserId;
              // Ensure the score is capped at 50
              const score = Math.min(user.score || 0, 50);
              const isCompleted = user.quiz_completed;
              const globalRank = startRank + index + 1;
              
              return (
                <TableRow 
                  key={user.id}
                  className={`hover:bg-secondary/10 transition-colors cursor-pointer 
                    ${isCurrentUser ? 'bg-primary/5' : ''}`}
                  onClick={() => handleRowClick(user.id)}
                >
                  <TableCell className="font-mono">
                    {globalRank === 1 && <Trophy className="inline mr-1 text-yellow-500 h-4 w-4" />}
                    {globalRank === 2 && <Trophy className="inline mr-1 text-gray-400 h-4 w-4" />}
                    {globalRank === 3 && <Trophy className="inline mr-1 text-amber-600 h-4 w-4" />}
                    {globalRank > 3 && `#${globalRank}`}
                  </TableCell>
                  <TableCell className="font-semibold">
                    {user.username || 'Anonymous'}
                    {isCurrentUser && <span className="ml-2 text-xs bg-primary/20 text-primary px-2 py-0.5 rounded-full">You</span>}
                  </TableCell>
                  <TableCell className="text-right font-mono">
                    {score}<span className="text-muted-foreground text-xs">/50</span>
                  </TableCell>
                  <TableCell className="text-right">
                    {isCompleted ? (
                      <span className="text-xs bg-green-100 text-green-800 px-2 py-0.5 rounded-full">Completed</span>
                    ) : (
                      <span className="text-xs bg-amber-100 text-amber-800 px-2 py-0.5 rounded-full">
                        Level {user.current_level || 1}
                      </span>
                    )}
                  </TableCell>
                  <TableCell className="text-right text-xs text-muted-foreground">
                    {user.last_completed_at && (
                      <span className="flex items-center justify-end gap-1">
                        <Clock className="h-3 w-3" />
                        {format(new Date(user.last_completed_at), 'MMM d, yyyy')}
                      </span>
                    )}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>
      
      {totalPages > 1 && (
        <Pagination>
          <PaginationContent>
            <PaginationItem>
              <PaginationPrevious 
                onClick={() => handlePageChange(currentPage - 1)}
                className={currentPage === 1 ? "pointer-events-none opacity-50" : ""}
              />
            </PaginationItem>
            
            {generatePaginationItems()}
            
            <PaginationItem>
              <PaginationNext 
                onClick={() => handlePageChange(currentPage + 1)}
                className={currentPage === totalPages ? "pointer-events-none opacity-50" : ""}
              />
            </PaginationItem>
          </PaginationContent>
        </Pagination>
      )}
    </div>
  );
}
