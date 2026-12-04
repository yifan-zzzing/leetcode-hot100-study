import json, unittest, itertools, random, copy
from collections import deque
S=json.load(open('lib/solutions.json'))
class ListNode:
    def __init__(self,val=0,next=None):self.val,self.next=val,next
class TreeNode:
    def __init__(self,val=0,left=None,right=None):self.val,self.left,self.right=val,left,right
class Node:
    def __init__(self,val=0,next=None,random=None):self.val,self.next,self.random=val,next,random

def chain(values):
    head=None
    for x in reversed(values):head=ListNode(x,head)
    return head

def values(head):
    result=[]
    while head:
        result.append(head.val);head=head.next
        assert len(result)<1000
    return result

def tree(a):
    if not a:return None
    root=TreeNode(a[0]);q=deque([root]);it=iter(a[1:])
    while q:
        node=q.popleft()
        for side in ('left','right'):
            try:v=next(it)
            except StopIteration:return root
            if v is not None:
                child=TreeNode(v);setattr(node,side,child);q.append(child)
    return root

def level(root):
    q=deque([root]);out=[]
    while q:
        node=q.popleft();out.append(node.val if node else None)
        if node:q.extend([node.left,node.right])
    while out and out[-1] is None:out.pop()
    return out
covered=set()
def load(i,cls='Solution'):
    env={'ListNode':ListNode,'TreeNode':TreeNode,'Node':Node}
    exec(S[str(i)]['code'],env);covered.add(i)
    return env[cls]
def call(i,method,*args):return getattr(load(i)(),method)(*args)
class SolutionsTest(unittest.TestCase):
    def test_examples(self):
        cases=[
        (1,'twoSum',([2,7,11,15],9),[0,1]),(128,'longestConsecutive',([100,4,200,1,3,2,2],),4),
        (11,'maxArea',([1,8,6,2,5,4,8,3,7],),49),(42,'trap',([0,1,0,2,1,0,1,3,2,1,2,1],),6),
        (3,'lengthOfLongestSubstring',('abba',),2),(438,'findAnagrams',('cbaebabacd','abc'),[0,6]),
        (560,'subarraySum',([1,-1,0],0),3),(239,'maxSlidingWindow',([1,3,-1,-3,5,3,6,7],3),[3,3,5,5,6,7]),
        (76,'minWindow',('ADOBECODEBANC','ABC'),'BANC'),(76,'minWindow',('a','aa'),''),
        (53,'maxSubArray',([-2,1,-3,4,-1,2,1,-5,4],),6),(53,'maxSubArray',([-3,-1,-2],),-1),
        (56,'merge',([[1,3],[2,6],[8,10],[15,18]],),[[1,6],[8,10],[15,18]]),
        (238,'productExceptSelf',([1,2,3,4],),[24,12,8,6]),(238,'productExceptSelf',([0,1,0],),[0,0,0]),
        (41,'firstMissingPositive',([3,4,-1,1],),2),(54,'spiralOrder',([[1,2,3],[4,5,6],[7,8,9]],),[1,2,3,6,9,8,7,4,5]),
        (54,'spiralOrder',([[1],[2],[3]],),[1,2,3]),(240,'searchMatrix',([[1,4,7],[2,5,8],[3,6,9]],6),True),
        (200,'numIslands',([list('11000'),list('11000'),list('00100'),list('00011')],),3),
        (994,'orangesRotting',([[2,1,1],[1,1,0],[0,1,1]],),4),(994,'orangesRotting',([[0,2]],),0),
        (207,'canFinish',(2,[[1,0],[0,1]]),False),(207,'canFinish',(2,[[1,0]]),True),
        (35,'searchInsert',([1,3,5,6],7),4),(74,'searchMatrix',([[1,3,5],[7,9,11]],9),True),
        (34,'searchRange',([5,7,7,8,8,10],8),[3,4]),(34,'searchRange',([],0),[-1,-1]),
        (33,'search',([4,5,6,7,0,1,2],0),4),(153,'findMin',([3,4,5,1,2],),1),
        (4,'findMedianSortedArrays',([1,3],[2]),2),(4,'findMedianSortedArrays',([],[1,2]),1.5),
        (20,'isValid',('([{}])',),True),(20,'isValid',('([)]',),False),
        (394,'decodeString',('3[a2[c]]',),'accaccacc'),(739,'dailyTemperatures',([73,74,75,71,69,72,76,73],),[1,1,4,2,1,1,0,0]),
        (84,'largestRectangleArea',([2,1,5,6,2,3],),10),(215,'findKthLargest',([3,2,1,5,6,4],2),5),
        (121,'maxProfit',([7,1,5,3,6,4],),5),(55,'canJump',([3,2,1,0,4],),False),
        (45,'jump',([2,3,1,1,4],),2),(45,'jump',([0],),0),(763,'partitionLabels',('ababcbacadefegdehijhklij',),[9,7,8]),
        (70,'climbStairs',(5,),8),(118,'generate',(5,),[[1],[1,1],[1,2,1],[1,3,3,1],[1,4,6,4,1]]),
        (198,'rob',([2,7,9,3,1],),12),(279,'numSquares',(12,),3),(322,'coinChange',([1,2,5],11),3),
        (322,'coinChange',([2],3),-1),(139,'wordBreak',('leetcode',['leet','code']),True),
        (139,'wordBreak',('catsandog',['cats','dog','sand','and','cat']),False),
        (300,'lengthOfLIS',([10,9,2,5,3,7,101,18],),4),(152,'maxProduct',([-2,3,-4],),24),
        (416,'canPartition',([1,5,11,5],),True),(416,'canPartition',([1,2,5],),False),
        (32,'longestValidParentheses',(')()())',),4),(62,'uniquePaths',(3,7),28),
        (64,'minPathSum',([[1,3,1],[1,5,1],[4,2,1]],),7),(1143,'longestCommonSubsequence',('abcde','ace'),3),
        (72,'minDistance',('horse','ros'),3),(72,'minDistance',('','abc'),3),
        (136,'singleNumber',([4,1,2,1,2],),4),(169,'majorityElement',([2,2,1,1,1,2,2],),2),
        (287,'findDuplicate',([1,3,4,2,2],),2),(287,'findDuplicate',([3,3,3,3,3],),3)]
        for i,m,args,expected in cases:
            with self.subTest(problem=i,args=args):self.assertEqual(call(i,m,*args),expected)
    def test_mutation_and_combinatorics(self):
        cases=[(283,'moveZeroes',[0,1,0,3,12],(),[1,3,12,0,0]),(189,'rotate',[1,2,3,4,5,6,7],(3,),[5,6,7,1,2,3,4]),
        (73,'setZeroes',[[1,1,1],[1,0,1],[1,1,1]],(),[[1,0,1],[0,0,0],[1,0,1]]),
        (48,'rotate',[[1,2,3],[4,5,6],[7,8,9]],(),[[7,4,1],[8,5,2],[9,6,3]]),
        (75,'sortColors',[2,0,2,1,1,0],(),[0,0,1,1,2,2]),(31,'nextPermutation',[1,2,3],(),[1,3,2]),
        (31,'nextPermutation',[3,2,1],(),[1,2,3])]
        for i,m,a,rest,expected in cases:
            call(i,m,a,*rest);self.assertEqual(a,expected)
        self.assertEqual(sorted(map(sorted,call(49,'groupAnagrams',['eat','tea','tan','ate','nat','bat']))),[['ate','eat','tea'],['bat'],['nat','tan']])
        self.assertEqual(sorted(call(15,'threeSum',[-1,0,1,2,-1,-4])),[[-1,-1,2],[-1,0,1]])
        self.assertEqual(sorted(map(tuple,call(46,'permute',[1,2,3]))),sorted(itertools.permutations([1,2,3])))
        self.assertEqual(sorted(map(tuple,call(78,'subsets',[1,2,3]))),sorted(c for k in range(4) for c in itertools.combinations([1,2,3],k)))
        self.assertEqual(call(17,'letterCombinations','23'),['ad','ae','af','bd','be','bf','cd','ce','cf'])
        self.assertEqual(sorted(call(39,'combinationSum',[2,3,6,7],7)),[[2,2,3],[7]])
        self.assertEqual(sorted(call(22,'generateParenthesis',3)),sorted(['((()))','(()())','(())()','()(())','()()()']))
        board=[list('ABCE'),list('SFCS'),list('ADEE')];before=copy.deepcopy(board)
        self.assertTrue(call(79,'exist',board,'ABCCED'));self.assertEqual(board,before)
        self.assertFalse(call(79,'exist',board,'ABCB'));self.assertEqual(board,before)
        self.assertEqual(call(131,'partition','aab'),[['a','a','b'],['aa','b']])
        queens=call(51,'solveNQueens',4);self.assertEqual(len(queens),2)
        for board in queens:
            coords=[(r,row.index('Q')) for r,row in enumerate(board)]
            self.assertEqual(len(set(c for r,c in coords)),4)
            self.assertEqual(len(set(r-c for r,c in coords)),4);self.assertEqual(len(set(r+c for r,c in coords)),4)
        self.assertEqual(set(call(347,'topKFrequent',[1,1,1,2,2,3],2)),{1,2})
        self.assertIn(call(5,'longestPalindrome','babad'),['bab','aba'])
    def test_lists(self):
        for i,m,a,rest,expected in [(206,'reverseList',[1,2,3],(),[3,2,1]),(19,'removeNthFromEnd',[1],(1,),[]),
            (24,'swapPairs',[1,2,3],(),[2,1,3]),(25,'reverseKGroup',[1,2,3,4,5],(2,),[2,1,4,3,5]),
            (148,'sortList',[4,2,1,3],(),[1,2,3,4])]:
            self.assertEqual(values(call(i,m,chain(a),*rest)),expected)
        self.assertEqual(values(call(21,'mergeTwoLists',chain([1,2,4]),chain([1,3,4]))),[1,1,2,3,4,4])
        self.assertEqual(values(call(2,'addTwoNumbers',chain([9,9]),chain([1]))),[0,0,1])
        self.assertEqual(values(call(23,'mergeKLists',[chain([1,4,5]),chain([1,3,4]),chain([2,6])])),[1,1,2,3,4,4,5,6])
        for a in ([1,2,2,1],[1,2],[1]):
            h=chain(a);self.assertEqual(call(234,'isPalindrome',h),a==a[::-1]);self.assertEqual(values(h),a)
        common=chain([8,4,5]);a=ListNode(4,ListNode(1,common));b=ListNode(5,ListNode(6,ListNode(1,common)))
        self.assertIs(call(160,'getIntersectionNode',a,b),common)
        self.assertIsNone(call(160,'getIntersectionNode',chain([1]),chain([1])))
        a=chain([3,2,0,-4]);a.next.next.next.next=a.next
        self.assertTrue(call(141,'hasCycle',a));self.assertIs(call(142,'detectCycle',a),a.next)
        self.assertFalse(call(141,'hasCycle',chain([1,2])));self.assertIsNone(call(142,'detectCycle',None))
        a=Node(7);b=Node(13);a.next=b;b.random=a;a.random=b
        c=call(138,'copyRandomList',a);self.assertIsNot(c,a);self.assertIs(c.random,c.next);self.assertIs(c.next.random,c);self.assertIsNot(c.next,b)
    def test_trees(self):
        self.assertEqual(call(94,'inorderTraversal',tree([1,None,2,3])),[1,3,2])
        self.assertEqual(call(104,'maxDepth',tree([3,9,20,None,None,15,7])),3)
        self.assertEqual(level(call(226,'invertTree',tree([4,2,7,1,3,6,9]))),[4,7,2,9,6,3,1])
        self.assertTrue(call(101,'isSymmetric',tree([1,2,2,3,4,4,3])))
        self.assertEqual(call(543,'diameterOfBinaryTree',tree([1,2,3,4,5])),3)
        self.assertEqual(call(102,'levelOrder',tree([3,9,20,None,None,15,7])),[[3],[9,20],[15,7]])
        root=call(108,'sortedArrayToBST',[-10,-3,0,5,9]);self.assertEqual(call(94,'inorderTraversal',root),[-10,-3,0,5,9])
        self.assertFalse(call(98,'isValidBST',tree([5,1,4,None,None,3,6])))
        self.assertEqual(call(230,'kthSmallest',tree([3,1,4,None,2]),1),1)
        self.assertEqual(call(199,'rightSideView',tree([1,2,3,None,5,None,4])),[1,3,4])
        root=tree([1,2,5,3,4,None,6]);call(114,'flatten',root);out=[]
        while root:self.assertIsNone(root.left);out.append(root.val);root=root.right
        self.assertEqual(out,[1,2,3,4,5,6])
        self.assertEqual(level(call(105,'buildTree',[3,9,20,15,7],[9,3,15,20,7])),[3,9,20,None,None,15,7])
        self.assertEqual(call(437,'pathSum',tree([10,5,-3,3,2,None,11,3,-2,None,1]),8),3)
        root=tree([3,5,1,6,2,0,8,None,None,7,4]);self.assertIs(call(236,'lowestCommonAncestor',root,root.left,root.left.right.right),root.left)
        self.assertEqual(call(124,'maxPathSum',tree([-10,9,20,None,None,15,7])),42)
        self.assertEqual(call(124,'maxPathSum',tree([-3])),-3)
    def test_design(self):
        cache=load(146,'LRUCache')(2);cache.put(1,1);cache.put(2,2);self.assertEqual(cache.get(1),1);cache.put(3,3);self.assertEqual(cache.get(2),-1);cache.put(1,8);self.assertEqual(cache.get(1),8)
        trie=load(208,'Trie')();trie.insert('apple');self.assertTrue(trie.search('apple'));self.assertFalse(trie.search('app'));self.assertTrue(trie.startsWith('app'));trie.insert('app');self.assertTrue(trie.search('app'))
        stack=load(155,'MinStack')();stack.push(-2);stack.push(0);stack.push(-3);self.assertEqual(stack.getMin(),-3);stack.pop();self.assertEqual(stack.top(),0);self.assertEqual(stack.getMin(),-2)
        median=load(295,'MedianFinder')();median.addNum(1);median.addNum(2);self.assertEqual(median.findMedian(),1.5);median.addNum(3);self.assertEqual(median.findMedian(),2)
    def test_randomized(self):
        random.seed(100)
        for _ in range(100):
            a=[random.randint(-5,5) for _ in range(random.randint(1,9))]
            expected=max(sum(a[i:j]) for i in range(len(a)) for j in range(i+1,len(a)+1))
            self.assertEqual(call(53,'maxSubArray',a),expected)
            k=random.randint(-5,5)
            self.assertEqual(call(560,'subarraySum',a,k),sum(sum(a[i:j])==k for i in range(len(a)) for j in range(i+1,len(a)+1)))
            height=[abs(x) for x in a]
            water=sum(min(max(height[:i+1]),max(height[i:]))-x for i,x in enumerate(height))
            self.assertEqual(call(42,'trap',height),water)
            self.assertEqual(call(84,'largestRectangleArea',height),max(min(height[i:j])*(j-i) for i in range(len(a)) for j in range(i+1,len(a)+1)))
            x=sorted(a[:len(a)//2]);y=sorted(a[len(a)//2:]);joined=sorted(a);n=len(a)
            self.assertEqual(call(4,'findMedianSortedArrays',x,y),(joined[(n-1)//2]+joined[n//2])/2)
    def test_z_coverage(self):self.assertEqual(covered,{int(k) for k in S})
if __name__=='__main__':unittest.main()
